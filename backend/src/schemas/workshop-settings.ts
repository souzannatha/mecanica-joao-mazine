import { z } from "zod";

export const workshopSettingsSchema = z.object({
  workshopName: z.string().trim().min(1).max(160),
  taxId: z.string().trim().min(1).max(160),
  email: z.email(),
  phone: z.string().trim().min(1).max(30),
  whatsapp: z.string().trim().min(1).max(30),
  street: z.string().trim().min(1).max(160),
  streetNumber: z.string().trim().min(1).max(30),
  neighborhood: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().length(2).toUpperCase(),
  pixKey: z.string().trim().min(1).max(160),
  beneficiary: z.string().trim().min(1).max(160),
});

export const partialWorkshopSettingsSchema = workshopSettingsSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0);
