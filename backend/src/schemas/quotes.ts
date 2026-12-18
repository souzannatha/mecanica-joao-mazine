import { z } from "zod";
import { brazilianStateSchema } from "./shared.ts";

const quoteItemSchema = z.object({
  quantity: z
    .number()
    .positive()
    .max(100_000)
    .refine((value) => Number.isInteger(value * 1000), "Use no máximo três casas decimais."),
  description: z.string().trim().min(1).max(300),
  unitPrice: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
});

const quoteFields = {
  customerId: z.uuid(),
  vehicleId: z.uuid(),
  phone: z.string().trim().min(1).max(20).optional(),
  address: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  state: brazilianStateSchema.optional(),
  includeNotes: z.boolean().default(false),
  notes: z.string().trim().max(2000).default(""),
  items: z.array(quoteItemSchema).min(1).max(100),
};

export const createQuoteSchema = z.object(quoteFields);
export const replaceQuoteSchema = z.object(quoteFields);

export const patchQuoteSchema = z
  .object({
    customerId: z.uuid().optional(),
    vehicleId: z.uuid().optional(),
    phone: z.string().trim().min(1).max(20).optional(),
    address: z.string().trim().max(200).optional(),
    city: z.string().trim().max(100).optional(),
    state: brazilianStateSchema.optional(),
    includeNotes: z.boolean().optional(),
    notes: z.string().trim().max(2000).optional(),
    items: z.array(quoteItemSchema).min(1).max(100).optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

export const quoteIdParamsSchema = z.object({ id: z.uuid() });

export const quoteListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  customerId: z.uuid().optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  plate: z.string().trim().max(10).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.enum(["createdAt", "-createdAt"]).default("-createdAt"),
}).refine((query) => !query.from || !query.to || query.from <= query.to, {
  path: ["to"],
  message: "A data final deve ser igual ou posterior à inicial.",
});
