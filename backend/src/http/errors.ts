import type { FastifyReply } from "fastify";
import type { ZodError } from "zod";

export function sendError(
  reply: FastifyReply,
  statusCode: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
) {
  return reply.code(statusCode).send({
    error: {
      code,
      message,
      ...(fields ? { fields } : {}),
    },
  });
}

export function sendValidationError(reply: FastifyReply, error: ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.join(".");
    if (field && !fields[field]) fields[field] = issue.message;
  }

  return sendError(reply, 400, "VALIDATION_ERROR", "Os dados enviados são inválidos.", fields);
}
