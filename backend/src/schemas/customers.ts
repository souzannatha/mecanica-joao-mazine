import { z } from "zod";
import { brazilianStateSchema } from "./shared.ts";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^\(\d{2}\) \d{5}-\d{4}$/, "Informe o telefone no formato (99) 99999-9999.");

const customerFields = {
  name: z.string().trim().min(1).max(120),
  phone: phoneSchema,
  address: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  state: brazilianStateSchema.optional(),
};

export const createCustomerSchema = z.object({
  ...customerFields,
  city: customerFields.city.default("Cornélio Procópio"),
  state: customerFields.state.default("PR"),
});

export const updateCustomerSchema = z
  .object({
    ...customerFields,
    address: customerFields.address.nullable(),
    city: customerFields.city.nullable(),
    state: customerFields.state.nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const createVehicleSchema = z.object({
  car: z.string().trim().min(1).max(100),
  plate: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}-?[0-9][0-9]{3}$|^[A-Z]{3}[0-9][A-Z][0-9]{2}$/, "Informe uma placa válida.")
    .transform((value) =>
      /^[A-Z]{3}[0-9]{4}$/.test(value) ? `${value.slice(0, 3)}-${value.slice(3)}` : value,
    ),
});

export const updateVehicleSchema = createVehicleSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const customerIdParamsSchema = z.object({ id: z.uuid() });
export const vehicleParamsSchema = z.object({ id: z.uuid(), vehicleId: z.uuid() });

export const customerListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.enum(["name", "-name", "createdAt", "-createdAt"]).default("-createdAt"),
});
