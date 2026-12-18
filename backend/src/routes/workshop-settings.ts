import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { db } from "../db/index.ts";
import { workshopSettings } from "../db/schema.ts";
import { sendError, sendValidationError } from "../http/errors.ts";
import { partialWorkshopSettingsSchema, workshopSettingsSchema } from "../schemas/workshop-settings.ts";

async function readWorkshopSettings() {
  const [settings] = await db
    .select({
      workshopName: workshopSettings.workshopName,
      taxId: workshopSettings.taxId,
      email: workshopSettings.email,
      phone: workshopSettings.phone,
      whatsapp: workshopSettings.whatsapp,
      street: workshopSettings.street,
      streetNumber: workshopSettings.streetNumber,
      neighborhood: workshopSettings.neighborhood,
      city: workshopSettings.city,
      state: workshopSettings.state,
      pixKey: workshopSettings.pixKey,
      beneficiary: workshopSettings.beneficiary,
    })
    .from(workshopSettings)
    .where(eq(workshopSettings.singletonKey, 1))
    .limit(1);
  return settings;
}

export async function workshopSettingsRoutes(app: FastifyInstance) {
  app.get("/workshop-settings", { preHandler: app.authenticate }, async (_request, reply) => {
    const settings = await readWorkshopSettings();
    if (!settings) {
      return sendError(reply, 503, "WORKSHOP_SETTINGS_NOT_INITIALIZED", "Execute o seed do banco para inicializar a oficina.");
    }
    return reply.code(200).send(settings);
  });

  app.put("/workshop-settings", { preHandler: app.authenticate }, async (request, reply) => {
    const parsed = workshopSettingsSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);

    const [settings] = await db
      .update(workshopSettings)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(workshopSettings.singletonKey, 1))
      .returning();
    if (!settings) {
      return sendError(reply, 503, "WORKSHOP_SETTINGS_NOT_INITIALIZED", "Execute o seed do banco para inicializar a oficina.");
    }
    const { singletonKey: _singletonKey, createdAt: _createdAt, updatedAt: _updatedAt, ...response } = settings;
    return reply.code(200).send(response);
  });

  app.patch("/workshop-settings", { preHandler: app.authenticate }, async (request, reply) => {
    const parsed = partialWorkshopSettingsSchema.safeParse(request.body);
    if (!parsed.success) return sendValidationError(reply, parsed.error);

    const [settings] = await db
      .update(workshopSettings)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(workshopSettings.singletonKey, 1))
      .returning();
    if (!settings) {
      return sendError(reply, 503, "WORKSHOP_SETTINGS_NOT_INITIALIZED", "Execute o seed do banco para inicializar a oficina.");
    }
    const { singletonKey: _singletonKey, createdAt: _createdAt, updatedAt: _updatedAt, ...response } = settings;
    return reply.code(200).send(response);
  });
}
