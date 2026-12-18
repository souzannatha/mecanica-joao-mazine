import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.ts";
import { users } from "../db/schema.ts";
import { sendError, sendValidationError } from "../http/errors.ts";

const userIdSchema = z.object({ id: z.uuid() });
const updateUserSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    email: z.email(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export async function userRoutes(app: FastifyInstance) {
  app.get(
    "/users/:id",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const params = userIdSchema.safeParse(request.params);
      if (!params.success) return sendValidationError(reply, params.error);
      if (params.data.id !== request.user.sub) {
        return sendError(reply, 404, "NOT_FOUND", "Usuário não encontrado.");
      }

      const [user] = await db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(eq(users.id, params.data.id))
        .limit(1);
      if (!user)
        return sendError(reply, 404, "NOT_FOUND", "Usuário não encontrado.");
      return reply.code(200).send(user);
    },
  );

  app.patch(
    "/users/:id",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const params = userIdSchema.safeParse(request.params);
      if (!params.success) return sendValidationError(reply, params.error);
      if (params.data.id !== request.user.sub) {
        return sendError(reply, 404, "NOT_FOUND", "Usuário não encontrado.");
      }

      const parsed = updateUserSchema.safeParse(request.body);
      if (!parsed.success) return sendValidationError(reply, parsed.error);

      try {
        const [user] = await db
          .update(users)
          .set({
            ...parsed.data,
            email: parsed.data.email?.toLowerCase(),
            updatedAt: new Date(),
          })
          .where(eq(users.id, params.data.id))
          .returning({ id: users.id, name: users.name, email: users.email });
        if (!user)
          return sendError(reply, 404, "NOT_FOUND", "Usuário não encontrado.");
        return reply.code(200).send(user);
      } catch (error) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "23505"
        ) {
          return sendError(
            reply,
            409,
            "CONFLICT",
            "Já existe um usuário com esse e-mail.",
          );
        }
        throw error;
      }
    },
  );
}
