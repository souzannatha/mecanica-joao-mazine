import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { and, eq, gt, isNull } from "drizzle-orm";
import { authSessions, users } from "./db/schema.ts";
import { db } from "./db/index.ts";
import { env } from "./env/index.ts";
import { sendError } from "./http/errors.ts";
import { authRoutes } from "./routes/auth.ts";
import { userRoutes } from "./routes/users.ts";
import { workshopSettingsRoutes } from "./routes/workshop-settings.ts";

export const app = Fastify({ logger: false });

const developmentOrigins =
  env.NODE_ENV === "dev" ? ["http://localhost:5173", "http://127.0.0.1:5173"] : [];
const allowedOrigins = new Set([...developmentOrigins, ...env.CORS_ORIGINS]);

app.register(cors, {
  origin(origin, callback) {
    callback(null, origin === undefined || allowedOrigins.has(origin));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600,
});
app.register(jwt, {
  secret: env.ACCESS_TOKEN_SECRET,
  sign: { expiresIn: "15m" },
});
app.register(rateLimit, {
  global: false,
  errorResponseBuilder: (_request, context) => ({
    statusCode: context.statusCode,
    error: {
      code: "RATE_LIMITED",
      message: "Limite de tentativas excedido. Tente novamente mais tarde.",
    },
  }),
});

app.decorate("authenticate", async (request, reply) => {
  try {
    await request.jwtVerify();
  } catch {
    return sendError(reply, 401, "UNAUTHORIZED", "Autenticação necessária.");
  }

  const claims = request.user;
  if (!claims.sub || !claims.sessionId || !claims.jti) {
    return sendError(reply, 401, "UNAUTHORIZED", "Token inválido.");
  }

  const [session] = await db
    .select({ id: authSessions.id })
    .from(authSessions)
    .innerJoin(users, eq(authSessions.userId, users.id))
    .where(
      and(
        eq(authSessions.id, claims.sessionId),
        eq(authSessions.userId, claims.sub),
        eq(authSessions.accessTokenId, claims.jti),
        isNull(authSessions.revokedAt),
        gt(authSessions.expiresAt, new Date()),
        eq(users.active, true),
      ),
    )
    .limit(1);

  if (!session) return sendError(reply, 401, "UNAUTHORIZED", "Sessão inválida ou expirada.");
});

app.setErrorHandler((error, _request, reply) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    error.statusCode === 429
  ) {
    return sendError(reply, 429, "RATE_LIMITED", "Limite de tentativas excedido. Tente novamente mais tarde.");
  }
  return reply.send(error);
});

app.get("/api/v1/health", async () => ({ status: "ok" }));
app.register(authRoutes, { prefix: "/api/v1" });
app.register(userRoutes, { prefix: "/api/v1" });
app.register(workshopSettingsRoutes, { prefix: "/api/v1" });
