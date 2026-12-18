import { PassThrough } from "node:stream";
import PDFDocument from "pdfkit";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  lt,
  or,
} from "drizzle-orm";
import { db } from "../db/index.ts";
import { auditEvents, customers, quoteItems, quotes, vehicles, workshopSettings } from "../db/schema.ts";
import { sendError, sendValidationError } from "../http/errors.ts";
import { calculateQuoteItems, type QuoteItemInput } from "../lib/quote-money.ts";
import { getQuoteCustomerProfileChanges } from "../lib/quote-customer-profile.ts";
import { updateCustomerSchema } from "../schemas/customers.ts";
import {
  createQuoteSchema,
  patchQuoteSchema,
  quoteIdParamsSchema,
  quoteListQuerySchema,
  replaceQuoteSchema,
} from "../schemas/quotes.ts";

function toQuoteResponse(quote: typeof quotes.$inferSelect, items: (typeof quoteItems.$inferSelect)[]) {
  return {
    ...quote,
    number: String(quote.number).padStart(4, "0"),
    items: items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      description: item.description,
      unitPrice: item.unitPrice,
      total: item.total,
    })),
  };
}

async function loadQuote(id: string) {
  const [quote] = await db.select().from(quotes).where(eq(quotes.id, id)).limit(1);
  if (!quote) return undefined;
  const items = await db.select().from(quoteItems).where(eq(quoteItems.quoteId, quote.id));
  return toQuoteResponse(quote, items);
}

function quoteFilters(query: {
  search?: string;
  customerId?: string;
  from?: string;
  to?: string;
  plate?: string;
}) {
  const conditions = [];
  if (query.customerId) conditions.push(eq(quotes.customerId, query.customerId));
  if (query.from) conditions.push(gte(quotes.createdAt, new Date(`${query.from}T00:00:00.000Z`)));
  if (query.to) {
    const end = new Date(`${query.to}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    conditions.push(lt(quotes.createdAt, end));
  }
  if (query.plate) conditions.push(ilike(quotes.plate, `%${query.plate}%`));
  if (query.search) {
    const pattern = `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      or(
        ilike(quotes.customerName, pattern),
        ilike(quotes.phone, pattern),
        ilike(quotes.car, pattern),
        ilike(quotes.plate, pattern),
        exists(
          db
            .select({ id: quoteItems.id })
            .from(quoteItems)
            .where(and(eq(quoteItems.quoteId, quotes.id), ilike(quoteItems.description, pattern))),
        ),
      ),
    );
  }
  return conditions.length ? and(...conditions) : undefined;
}

async function listQuotes(query: {
  search?: string;
  customerId?: string;
  from?: string;
  to?: string;
  plate?: string;
  page: number;
  pageSize: number;
  sort: "createdAt" | "-createdAt";
}) {
  const where = quoteFilters(query);
  const [totalRow] = await db.select({ total: count() }).from(quotes).where(where);
  const rows = await db
    .select()
    .from(quotes)
    .where(where)
    .orderBy(query.sort === "createdAt" ? asc(quotes.createdAt) : desc(quotes.createdAt), asc(quotes.id))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);
  const ids = rows.map((quote) => quote.id);
  const items = ids.length ? await db.select().from(quoteItems).where(inArray(quoteItems.quoteId, ids)) : [];
  const itemsByQuote = new Map<string, typeof items>();
  for (const item of items) {
    const quoteItemsForId = itemsByQuote.get(item.quoteId) ?? [];
    quoteItemsForId.push(item);
    itemsByQuote.set(item.quoteId, quoteItemsForId);
  }
  const total = totalRow?.total ?? 0;
  return {
    data: rows.map((quote) => toQuoteResponse(quote, itemsByQuote.get(quote.id) ?? [])),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

function currency(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}

async function renderQuotePdf(quote: NonNullable<Awaited<ReturnType<typeof loadQuote>>>, workshop: {
  workshopName: string;
  taxId: string;
  phone: string;
  whatsapp: string;
  street: string;
  streetNumber: string;
  neighborhood: string;
  city: string;
  state: string;
}) {
  const document = new PDFDocument({ size: "A4", margin: 48, info: { Title: `Orçamento ${quote.number}` } });
  const stream = new PassThrough();
  const chunks: Buffer[] = [];
  document.pipe(stream);
  stream.on("data", (chunk: Buffer) => chunks.push(chunk));
  const finished = new Promise<Buffer>((resolve, reject) => {
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
    document.on("error", reject);
  });

  document.fontSize(18).text(workshop.workshopName, { align: "center" });
  document.fontSize(9).text(`${workshop.taxId} | ${workshop.phone} | ${workshop.whatsapp}`, { align: "center" });
  document.text(`${workshop.street}, ${workshop.streetNumber} - ${workshop.neighborhood} - ${workshop.city}/${workshop.state}`, { align: "center" });
  document.moveDown();
  document.fontSize(16).text(`ORÇAMENTO ${quote.number}`, { align: "center" });
  document.moveDown();
  document.fontSize(11).text(`Emitido em: ${quote.createdAt.toISOString().slice(0, 10)}`);
  document.text(`Cliente: ${quote.customerName}`);
  document.text(`Telefone: ${quote.phone}`);
  document.text(`Endereço: ${[quote.address, quote.city, quote.state].filter(Boolean).join(" - ")}`);
  document.text(`Veículo: ${quote.car} | Placa: ${quote.plate}`);
  document.moveDown();
  document.fontSize(12).text("Itens", { underline: true });
  for (const item of quote.items) {
    document.fontSize(10).text(
      `${item.quantity} x ${item.description} — ${currency(item.unitPrice)} un. — ${currency(item.total)}`,
      { continued: false },
    );
  }
  document.moveDown();
  document.fontSize(11).text(`Subtotal: ${currency(quote.subtotal)}`, { align: "right" });
  document.fontSize(14).text(`Total: ${currency(quote.total)}`, { align: "right" });
  if (quote.includeNotes && quote.notes) {
    document.moveDown();
    document.fontSize(10).text(`Observações: ${quote.notes}`);
  }
  document.moveDown(3);
  document.fontSize(10).text("________________________________        ________________________________");
  document.text("Assinatura do cliente                         Assinatura da oficina");
  document.end();
  return finished;
}

export async function quoteRoutes(app: FastifyInstance) {
  app.get("/quotes", { preHandler: app.authenticate }, async (request, reply) => {
    const parsed = quoteListQuerySchema.safeParse(request.query);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    return reply.code(200).send(await listQuotes(parsed.data));
  });

  app.get("/customers/:id/quotes", { preHandler: app.authenticate }, async (request, reply) => {
    const params = quoteIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const [customer] = await db.select({ id: customers.id }).from(customers).where(eq(customers.id, params.data.id)).limit(1);
    if (!customer) return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    const parsed = quoteListQuerySchema.safeParse(request.query);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    return reply.code(200).send(await listQuotes({ ...parsed.data, customerId: customer.id }));
  });

  app.get("/quotes/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const params = quoteIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const quote = await loadQuote(params.data.id);
    if (!quote) return sendError(reply, 404, "NOT_FOUND", "Orçamento não encontrado.");
    return reply.code(200).send(quote);
  });

  app.post("/quotes", { preHandler: app.authenticate }, async (request, reply) => {
    const parsed = createQuoteSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    let calculated: ReturnType<typeof calculateQuoteItems>;
    try {
      calculated = calculateQuoteItems(parsed.data.items);
    } catch (error) {
      if (error instanceof RangeError) return sendError(reply, 400, "VALIDATION_ERROR", error.message);
      throw error;
    }
    if (calculated.subtotal === 0 && !parsed.data.notes.trim()) {
      return sendError(reply, 400, "VALIDATION_ERROR", "Informe o motivo quando o orçamento tiver total zero.", {
        notes: "O motivo é obrigatório para um orçamento sem cobrança.",
      });
    }
    const result = await db.transaction(async (transaction) => {
      const [customer] = await transaction
        .select()
        .from(customers)
        .where(eq(customers.id, parsed.data.customerId))
        .limit(1);
      if (!customer) return { error: "customer" as const };
      const [vehicle] = await transaction
        .select()
        .from(vehicles)
        .where(and(eq(vehicles.id, parsed.data.vehicleId), eq(vehicles.customerId, customer.id)))
        .limit(1);
      if (!vehicle) return { error: "vehicle" as const };

      const customerChanges = getQuoteCustomerProfileChanges(parsed.data, customer, customer);
      if (Object.keys(customerChanges).length) {
        const parsedCustomerChanges = updateCustomerSchema.safeParse(customerChanges);
        if (!parsedCustomerChanges.success) {
          return { error: "customer_validation" as const, validationError: parsedCustomerChanges.error };
        }
        const [updatedCustomer] = await transaction
          .update(customers)
          .set({ ...parsedCustomerChanges.data, updatedAt: new Date() })
          .where(eq(customers.id, customer.id))
          .returning();
        await transaction.insert(auditEvents).values({
          entityType: "customer",
          action: "updated",
          entityId: customer.id,
          customerId: customer.id,
          userId: request.user.sub,
          changes: { before: customer, after: updatedCustomer },
        });
      }

      const [created] = await transaction
        .insert(quotes)
        .values({
          customerId: customer.id,
          vehicleId: vehicle.id,
          customerName: customer.name,
          phone: parsed.data.phone ?? customer.phone,
          address: parsed.data.address ?? customer.address,
          city: parsed.data.city ?? customer.city,
          state: parsed.data.state ?? customer.state,
          car: vehicle.car,
          plate: vehicle.plate,
          includeNotes: calculated.subtotal === 0 || parsed.data.includeNotes,
          notes: parsed.data.notes,
          subtotal: calculated.subtotal,
          total: calculated.subtotal,
        })
        .returning();
      await transaction.insert(quoteItems).values(
        calculated.items.map((item) => ({
          quoteId: created.id,
          quantity: item.quantity,
          description: item.description,
          unitPrice: item.unitPrice,
          total: item.total,
        })),
      );
      await transaction.insert(auditEvents).values({
        entityType: "quote",
        action: "created",
        entityId: created.id,
        quoteId: created.id,
        userId: request.user.sub,
        changes: created,
      });
      return { quoteId: created.id };
    });
    if (result.error === "customer_validation") return sendValidationError(reply, result.validationError);
    if (result.error === "customer") return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    if (result.error === "vehicle") {
      return sendError(reply, 400, "INVALID_RELATION", "O veículo deve pertencer ao cliente selecionado.");
    }
    const quote = await loadQuote(result.quoteId);
    return reply.code(201).send(quote);
  });

  const updateQuote = async (
    id: string,
    input: z.infer<typeof patchQuoteSchema>,
    userId: string,
  ) => {
    return db.transaction(async (transaction) => {
      const [existing] = await transaction.select().from(quotes).where(eq(quotes.id, id)).limit(1);
      if (!existing) return { error: "quote" as const };
      const customerId = input.customerId ?? existing.customerId;
      const vehicleId = input.vehicleId ?? existing.vehicleId;
      const [customer] = await transaction.select().from(customers).where(eq(customers.id, customerId)).limit(1);
      if (!customer) return { error: "customer" as const };
      const [vehicle] = await transaction
        .select()
        .from(vehicles)
        .where(and(eq(vehicles.id, vehicleId), eq(vehicles.customerId, customerId)))
        .limit(1);
      if (!vehicle) return { error: "vehicle" as const };

      const oldItems = input.items
        ? undefined
        : await transaction.select().from(quoteItems).where(eq(quoteItems.quoteId, existing.id));
      const itemsToCalculate = input.items ?? (oldItems ?? []).map((item) => ({
        quantity: item.quantity,
        description: item.description,
        unitPrice: item.unitPrice,
      }));
      let calculated: ReturnType<typeof calculateQuoteItems>;
      try {
        calculated = calculateQuoteItems(itemsToCalculate);
      } catch (error) {
        if (error instanceof RangeError) return { error: "amount" as const };
        throw error;
      }
      const notes = input.notes ?? existing.notes;
      if (calculated.subtotal === 0 && !notes.trim()) return { error: "zero_total" as const };
      const contactBaseline = customerId === existing.customerId ? existing : customer;
      const customerChanges = getQuoteCustomerProfileChanges(input, contactBaseline, customer);
      if (Object.keys(customerChanges).length) {
        const parsedCustomerChanges = updateCustomerSchema.safeParse(customerChanges);
        if (!parsedCustomerChanges.success) {
          return { error: "customer_validation" as const, validationError: parsedCustomerChanges.error };
        }
        const [updatedCustomer] = await transaction
          .update(customers)
          .set({ ...parsedCustomerChanges.data, updatedAt: new Date() })
          .where(eq(customers.id, customer.id))
          .returning();
        await transaction.insert(auditEvents).values({
          entityType: "customer",
          action: "updated",
          entityId: customer.id,
          customerId: customer.id,
          userId,
          changes: { before: customer, after: updatedCustomer },
        });
      }

      const [updated] = await transaction
        .update(quotes)
        .set({
          customerId,
          vehicleId,
          customerName: customerId === existing.customerId ? existing.customerName : customer.name,
          phone: input.phone ?? (customerId === existing.customerId ? existing.phone : customer.phone),
          address: input.address ?? (customerId === existing.customerId ? existing.address : customer.address),
          city: input.city ?? (customerId === existing.customerId ? existing.city : customer.city),
          state: input.state ?? (customerId === existing.customerId ? existing.state : customer.state),
          car: vehicleId === existing.vehicleId ? existing.car : vehicle.car,
          plate: vehicleId === existing.vehicleId ? existing.plate : vehicle.plate,
          includeNotes: calculated.subtotal === 0 || (input.includeNotes ?? existing.includeNotes),
          notes,
          subtotal: calculated.subtotal,
          total: calculated.subtotal,
          updatedAt: new Date(),
        })
        .where(eq(quotes.id, existing.id))
        .returning();
      if (input.items) {
        await transaction.delete(quoteItems).where(eq(quoteItems.quoteId, existing.id));
        if (calculated.items.length) {
          await transaction.insert(quoteItems).values(
            calculated.items.map((item) => ({
              quoteId: existing.id,
              quantity: item.quantity,
              description: item.description,
              unitPrice: item.unitPrice,
              total: item.total,
            })),
          );
        }
      }
      await transaction.insert(auditEvents).values({
        entityType: "quote",
        action: "updated",
        entityId: existing.id,
        quoteId: existing.id,
        userId,
        changes: { before: existing, after: updated },
      });
      return { quoteId: existing.id };
    });
  };

  app.put("/quotes/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const params = quoteIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const parsed = replaceQuoteSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    const updated = await updateQuote(params.data.id, parsed.data, request.user.sub);
    if (updated.error === "customer_validation") return sendValidationError(reply, updated.validationError);
    if (updated.error === "quote") return sendError(reply, 404, "NOT_FOUND", "Orçamento não encontrado.");
    if (updated.error === "customer") return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    if (updated.error === "vehicle") return sendError(reply, 400, "INVALID_RELATION", "O veículo deve pertencer ao cliente selecionado.");
    if (updated.error === "amount") return sendError(reply, 400, "VALIDATION_ERROR", "O total do orçamento excede o limite permitido.");
    if (updated.error === "zero_total") return sendError(reply, 400, "VALIDATION_ERROR", "Informe o motivo quando o orçamento tiver total zero.");
    const quote = await loadQuote(updated.quoteId);
    return reply.code(200).send(quote);
  });

  app.patch("/quotes/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const params = quoteIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const parsed = patchQuoteSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    const updated = await updateQuote(params.data.id, parsed.data, request.user.sub);
    if (updated.error === "customer_validation") return sendValidationError(reply, updated.validationError);
    if (updated.error === "quote") return sendError(reply, 404, "NOT_FOUND", "Orçamento não encontrado.");
    if (updated.error === "customer") return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    if (updated.error === "vehicle") return sendError(reply, 400, "INVALID_RELATION", "O veículo deve pertencer ao cliente selecionado.");
    if (updated.error === "amount") return sendError(reply, 400, "VALIDATION_ERROR", "O total do orçamento excede o limite permitido.");
    if (updated.error === "zero_total") {
      return sendError(reply, 400, "VALIDATION_ERROR", "Informe o motivo quando o orçamento tiver total zero.", {
        notes: "O motivo é obrigatório para um orçamento sem cobrança.",
      });
    }
    const quote = await loadQuote(updated.quoteId);
    return reply.code(200).send(quote);
  });

  app.delete("/quotes/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const params = quoteIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const deleted = await db.transaction(async (transaction) => {
      const [quote] = await transaction.select().from(quotes).where(eq(quotes.id, params.data.id)).limit(1);
      if (!quote) return false;
      await transaction.delete(quotes).where(eq(quotes.id, quote.id));
      await transaction.insert(auditEvents).values({
        entityType: "quote",
        action: "deleted",
        entityId: quote.id,
        userId: request.user.sub,
        changes: quote,
      });
      return true;
    });
    if (!deleted) return sendError(reply, 404, "NOT_FOUND", "Orçamento não encontrado.");
    return reply.code(204).send();
  });

  app.get("/quotes/:id/history", { preHandler: app.authenticate }, async (request, reply) => {
    const params = quoteIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const [quote] = await db.select({ id: quotes.id }).from(quotes).where(eq(quotes.id, params.data.id)).limit(1);
    if (!quote) return sendError(reply, 404, "NOT_FOUND", "Orçamento não encontrado.");
    const history = await db
      .select({
        id: auditEvents.id,
        action: auditEvents.action,
        userId: auditEvents.userId,
        changes: auditEvents.changes,
        createdAt: auditEvents.createdAt,
      })
      .from(auditEvents)
      .where(eq(auditEvents.entityId, quote.id))
      .orderBy(desc(auditEvents.createdAt));
    return reply.code(200).send(history);
  });

  app.get("/quotes/:id/print", { preHandler: app.authenticate }, async (request, reply) => {
    const params = quoteIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const quote = await loadQuote(params.data.id);
    if (!quote) return sendError(reply, 404, "NOT_FOUND", "Orçamento não encontrado.");
    const [workshop] = await db
      .select({
        workshopName: workshopSettings.workshopName,
        taxId: workshopSettings.taxId,
        phone: workshopSettings.phone,
        whatsapp: workshopSettings.whatsapp,
        street: workshopSettings.street,
        streetNumber: workshopSettings.streetNumber,
        neighborhood: workshopSettings.neighborhood,
        city: workshopSettings.city,
        state: workshopSettings.state,
      })
      .from(workshopSettings)
      .limit(1);
    if (!workshop) {
      return sendError(reply, 503, "WORKSHOP_SETTINGS_NOT_INITIALIZED", "Execute o seed do banco para inicializar a oficina.");
    }
    return reply.code(200).send({ quote, workshop });
  });

  app.get("/quotes/:id/pdf", { preHandler: app.authenticate }, async (request, reply) => {
    const params = quoteIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const quote = await loadQuote(params.data.id);
    if (!quote) return sendError(reply, 404, "NOT_FOUND", "Orçamento não encontrado.");
    const [workshop] = await db
      .select({
        workshopName: workshopSettings.workshopName,
        taxId: workshopSettings.taxId,
        phone: workshopSettings.phone,
        whatsapp: workshopSettings.whatsapp,
        street: workshopSettings.street,
        streetNumber: workshopSettings.streetNumber,
        neighborhood: workshopSettings.neighborhood,
        city: workshopSettings.city,
        state: workshopSettings.state,
      })
      .from(workshopSettings)
      .limit(1);
    if (!workshop) {
      return sendError(reply, 503, "WORKSHOP_SETTINGS_NOT_INITIALIZED", "Execute o seed do banco para inicializar a oficina.");
    }
    const pdf = await renderQuotePdf(quote, workshop);
    return reply
      .type("application/pdf")
      .header("Content-Disposition", `attachment; filename="orcamento-${quote.number}.pdf"`)
      .send(pdf);
  });
}
