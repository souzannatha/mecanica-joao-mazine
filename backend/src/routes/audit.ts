import type { FastifyInstance } from "fastify";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.ts";
import { auditEvents } from "../db/schema.ts";
import { sendValidationError } from "../http/errors.ts";

const auditQuerySchema = z.object({
  entityType: z.enum(["customer", "quote"]).optional(),
  entityId: z.uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export async function auditRoutes(app: FastifyInstance) {
  app.get("/audit-events", { preHandler: app.authenticate }, async (request, reply) => {
    const parsed = auditQuerySchema.safeParse(request.query);
    if (!parsed.success) return sendValidationError(reply, parsed.error);
    const { entityType, entityId, page, pageSize } = parsed.data;
    const where = and(
      ...(entityType ? [eq(auditEvents.entityType, entityType)] : []),
      ...(entityId ? [eq(auditEvents.entityId, entityId)] : []),
    );
    const [totalRow] = await db.select({ total: count() }).from(auditEvents).where(where);
    const data = await db
      .select()
      .from(auditEvents)
      .where(where)
      .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize);
    const total = totalRow?.total ?? 0;
    return reply.code(200).send({
      data,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  });
}
