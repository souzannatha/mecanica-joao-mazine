import type { FastifyInstance } from "fastify";
import { and, asc, count, desc, eq, exists, ilike, inArray, max, or } from "drizzle-orm";
import { db } from "../db/index.ts";
import { auditEvents, customers, quotes, vehicles } from "../db/schema.ts";
import { sendError, sendValidationError } from "../http/errors.ts";
import {
  createCustomerSchema,
  createVehicleSchema,
  customerIdParamsSchema,
  customerListQuerySchema,
  updateCustomerSchema,
  updateVehicleSchema,
  vehicleParamsSchema,
} from "../schemas/customers.ts";

function customerSearch(search: string) {
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    ilike(customers.name, pattern),
    ilike(customers.phone, pattern),
    exists(
      db
        .select({ id: vehicles.id })
        .from(vehicles)
        .where(
          and(
            eq(vehicles.customerId, customers.id),
            or(ilike(vehicles.car, pattern), ilike(vehicles.plate, pattern)),
          ),
        ),
    ),
  );
}

async function customerExists(id: string) {
  const [customer] = await db.select({ id: customers.id }).from(customers).where(eq(customers.id, id)).limit(1);
  return customer;
}

export async function customerRoutes(app: FastifyInstance) {
  app.get("/customers", { preHandler: app.authenticate }, async (request, reply) => {
    const parsed = customerListQuerySchema.safeParse(request.query);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    const { search, page, pageSize, sort } = parsed.data;
    const where = search ? customerSearch(search) : undefined;
    const orderBy =
      sort === "name" ? asc(customers.name) :
      sort === "-name" ? desc(customers.name) :
      sort === "createdAt" ? asc(customers.createdAt) :
      desc(customers.createdAt);

    const [totalRow] = await db.select({ total: count() }).from(customers).where(where);
    const rows = await db
      .select({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        address: customers.address,
        city: customers.city,
        state: customers.state,
        createdAt: customers.createdAt,
        updatedAt: customers.updatedAt,
      })
      .from(customers)
      .where(where)
      .orderBy(orderBy, asc(customers.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const customerIds = rows.map((row) => row.id);
    const lastQuoteDates = customerIds.length
      ? await db
          .select({ customerId: quotes.customerId, lastQuoteDate: max(quotes.createdAt) })
          .from(quotes)
          .where(inArray(quotes.customerId, customerIds))
          .groupBy(quotes.customerId)
      : [];
    const lastQuoteByCustomer = new Map(lastQuoteDates.map((row) => [row.customerId, row.lastQuoteDate]));
    const total = totalRow?.total ?? 0;

    return reply.code(200).send({
      data: rows.map((row) => ({
        ...row,
        lastQuoteDate: lastQuoteByCustomer.get(row.id)?.toISOString().slice(0, 10) ?? null,
      })),
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  });

  app.get("/customers/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const params = customerIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const [customer] = await db.select().from(customers).where(eq(customers.id, params.data.id)).limit(1);
    if (!customer) return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    return reply.code(200).send(customer);
  });

  app.post("/customers", { preHandler: app.authenticate }, async (request, reply) => {
    const parsed = createCustomerSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    const [customer] = await db.transaction(async (transaction) => {
      const [created] = await transaction.insert(customers).values(parsed.data).returning();
      await transaction.insert(auditEvents).values({
        entityType: "customer",
        action: "created",
        entityId: created.id,
        customerId: created.id,
        userId: request.user.sub,
        changes: parsed.data,
      });
      return [created];
    });
    return reply.code(201).send(customer);
  });

  app.patch("/customers/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const params = customerIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const parsed = updateCustomerSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    const updated = await db.transaction(async (transaction) => {
      const [existing] = await transaction
        .select()
        .from(customers)
        .where(eq(customers.id, params.data.id))
        .limit(1);
      if (!existing) return undefined;
      const [customer] = await transaction
        .update(customers)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(customers.id, params.data.id))
        .returning();
      await transaction.insert(auditEvents).values({
        entityType: "customer",
        action: "updated",
        entityId: customer.id,
        customerId: customer.id,
        userId: request.user.sub,
        changes: { before: existing, after: customer },
      });
      return customer;
    });
    if (!updated) return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    return reply.code(200).send(updated);
  });

  app.delete("/customers/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const params = customerIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const deleted = await db.transaction(async (transaction) => {
      const [customer] = await transaction
        .select()
        .from(customers)
        .where(eq(customers.id, params.data.id))
        .limit(1);
      if (!customer) return false;
      await transaction.delete(customers).where(eq(customers.id, customer.id));
      await transaction.insert(auditEvents).values({
        entityType: "customer",
        action: "deleted",
        entityId: customer.id,
        userId: request.user.sub,
        changes: customer,
      });
      return true;
    });
    if (!deleted) return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    return reply.code(204).send();
  });

  app.get("/customers/:id/vehicles", { preHandler: app.authenticate }, async (request, reply) => {
    const params = customerIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    if (!(await customerExists(params.data.id))) {
      return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    }
    const rows = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.customerId, params.data.id))
      .orderBy(asc(vehicles.car), asc(vehicles.id));
    return reply.code(200).send(rows);
  });

  app.post("/customers/:id/vehicles", { preHandler: app.authenticate }, async (request, reply) => {
    const params = customerIdParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const parsed = createVehicleSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    const vehicle = await db.transaction(async (transaction) => {
      const [customer] = await transaction
        .select({ id: customers.id })
        .from(customers)
        .where(eq(customers.id, params.data.id))
        .limit(1);
      if (!customer) return undefined;
      const [created] = await transaction
        .insert(vehicles)
        .values({ ...parsed.data, customerId: customer.id })
        .returning();
      await transaction.insert(auditEvents).values({
        entityType: "customer",
        action: "vehicle.created",
        entityId: customer.id,
        customerId: customer.id,
        userId: request.user.sub,
        changes: created,
      });
      return created;
    });
    if (!vehicle) return sendError(reply, 404, "NOT_FOUND", "Cliente não encontrado.");
    return reply.code(201).send(vehicle);
  });

  app.patch("/customers/:id/vehicles/:vehicleId", { preHandler: app.authenticate }, async (request, reply) => {
    const params = vehicleParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const parsed = updateVehicleSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    const vehicle = await db.transaction(async (transaction) => {
      const [existing] = await transaction
        .select()
        .from(vehicles)
        .where(and(eq(vehicles.id, params.data.vehicleId), eq(vehicles.customerId, params.data.id)))
        .limit(1);
      if (!existing) return undefined;
      const [updated] = await transaction
        .update(vehicles)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(vehicles.id, existing.id))
        .returning();
      await transaction.insert(auditEvents).values({
        entityType: "customer",
        action: "vehicle.updated",
        entityId: existing.customerId,
        customerId: existing.customerId,
        userId: request.user.sub,
        changes: { before: existing, after: updated },
      });
      return updated;
    });
    if (!vehicle) return sendError(reply, 404, "NOT_FOUND", "Veículo não encontrado para esse cliente.");
    return reply.code(200).send(vehicle);
  });

  app.delete("/customers/:id/vehicles/:vehicleId", { preHandler: app.authenticate }, async (request, reply) => {
    const params = vehicleParamsSchema.safeParse(request.params);
    if (!params.success) return sendValidationError(reply, params.error);
    const deleted = await db.transaction(async (transaction) => {
      const [vehicle] = await transaction
        .select()
        .from(vehicles)
        .where(and(eq(vehicles.id, params.data.vehicleId), eq(vehicles.customerId, params.data.id)))
        .limit(1);
      if (!vehicle) return false;
      await transaction.insert(auditEvents).values({
        entityType: "customer",
        action: "vehicle.deleted",
        entityId: vehicle.customerId,
        customerId: vehicle.customerId,
        userId: request.user.sub,
        changes: vehicle,
      });
      await transaction.delete(vehicles).where(eq(vehicles.id, vehicle.id));
      return true;
    });
    if (!deleted) return sendError(reply, 404, "NOT_FOUND", "Veículo não encontrado para esse cliente.");
    return reply.code(204).send();
  });
}
