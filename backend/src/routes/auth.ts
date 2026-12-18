import { createHash, randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import type { FastifyInstance, FastifyReply } from "fastify";
import { and, eq, gt, isNull } from "drizzle-orm";
import { authSessions, users } from "../db/schema.ts";
import { db } from "../db/index.ts";
import { env } from "../env/index.ts";
import { sendError, sendValidationError } from "../http/errors.ts";
import { loginSchema } from "../schemas/auth.ts";

const accessTokenExpiresIn = 15 * 60;
const refreshTokenCookieMaxAge = 7 * 24 * 60 * 60;
const accessTokenCookieName = "accessToken";
const refreshTokenCookieName = "refreshToken";
const sessionDurationMs = {
  browser: 12 * 60 * 60 * 1000,
  remembered: 7 * 24 * 60 * 60 * 1000,
};
const secureCookies = env.NODE_ENV === "production";

function setAuthCookies(
  reply: FastifyReply,
  accessToken: string,
  refreshToken: string,
  rememberMe: boolean,
) {
  reply.setCookie(accessTokenCookieName, accessToken, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax",
    path: "/api/v1",
    maxAge: accessTokenExpiresIn,
  });
  reply.setCookie(refreshTokenCookieName, refreshToken, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax",
    path: "/api/v1/auth",
    ...(rememberMe ? { maxAge: refreshTokenCookieMaxAge } : {}),
  });
}

function clearAuthCookies(reply: FastifyReply) {
  reply.clearCookie(accessTokenCookieName, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax",
    path: "/api/v1",
  });
  reply.clearCookie(refreshTokenCookieName, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax",
    path: "/api/v1/auth",
  });
}

function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function createRefreshToken() {
  return randomBytes(32).toString("base64url");
}

function getSessionExpiry(rememberMe: boolean) {
  return new Date(Date.now() + (rememberMe ? sessionDurationMs.remembered : sessionDurationMs.browser));
}

async function createAccessToken(
  app: FastifyInstance,
  userId: string,
  sessionId: string,
  accessTokenId: string,
) {
  return app.jwt.sign(
    { sessionId },
    { sub: userId, jti: accessTokenId, expiresIn: accessTokenExpiresIn },
  );
}

function userResponse(user: { id: string; name: string; email: string }) {
  return { id: user.id, name: user.name, email: user.email };
}

export async function authRoutes(app: FastifyInstance) {
  const loginRateLimit = app.createRateLimit({
    max: 5,
    timeWindow: "15 minutes",
  });

  app.post(
    "/auth/login",
    async (request, reply) => {
      const rateLimit = await loginRateLimit(request);
      if (!rateLimit.isAllowed && rateLimit.isExceeded) {
        reply.header("retry-after", rateLimit.ttlInSeconds);
        return sendError(
          reply,
          429,
          "RATE_LIMITED",
          "Limite de tentativas excedido. Tente novamente mais tarde.",
        );
      }

      const parsed = loginSchema.safeParse(request.body);
      if (!parsed.success) return sendValidationError(reply, parsed.error);

      const { email, password, rememberMe } = parsed.data;
      const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);

      if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
        return sendError(reply, 401, "UNAUTHORIZED", "E-mail ou senha inválidos.");
      }

      const sessionId = randomUUID();
      const accessTokenId = randomUUID();
      const refreshToken = createRefreshToken();
      const expiresAt = getSessionExpiry(rememberMe);
      const accessToken = await createAccessToken(app, user.id, sessionId, accessTokenId);

      await db.insert(authSessions).values({
        id: sessionId,
        userId: user.id,
        refreshTokenHash: hashRefreshToken(refreshToken),
        accessTokenId,
        rememberMe,
        expiresAt,
      });

      await loginRateLimit(request, { refund: true });
      setAuthCookies(reply, accessToken, refreshToken, rememberMe);
      return reply.code(200).send({ user: userResponse(user) });
    },
  );

  app.post("/auth/logout", { preHandler: app.authenticate }, async (request, reply) => {
    await db
      .update(authSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(authSessions.id, request.user.sessionId), isNull(authSessions.revokedAt)));

    clearAuthCookies(reply);
    return reply.code(204).send();
  });

  app.post("/auth/refresh", async (request, reply) => {
    const refreshToken = request.cookies[refreshTokenCookieName];
    if (!refreshToken) {
      clearAuthCookies(reply);
      return sendError(reply, 401, "UNAUTHORIZED", "Refresh token inválido ou expirado.");
    }

    const tokenHash = hashRefreshToken(refreshToken);
    const now = new Date();
    const [session] = await db
      .select({
        id: authSessions.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        rememberMe: authSessions.rememberMe,
      })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(
        and(
          eq(authSessions.refreshTokenHash, tokenHash),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, now),
          eq(users.active, true),
        ),
      )
      .limit(1);

    if (!session) {
      clearAuthCookies(reply);
      return sendError(reply, 401, "UNAUTHORIZED", "Refresh token inválido ou expirado.");
    }

    const nextRefreshToken = createRefreshToken();
    const nextTokenHash = hashRefreshToken(nextRefreshToken);
    const accessTokenId = randomUUID();
    const accessToken = await createAccessToken(app, session.userId, session.id, accessTokenId);
    const [rotated] = await db
      .update(authSessions)
      .set({
        refreshTokenHash: nextTokenHash,
        accessTokenId,
        expiresAt: getSessionExpiry(session.rememberMe),
      })
      .where(
        and(
          eq(authSessions.id, session.id),
          eq(authSessions.refreshTokenHash, tokenHash),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, now),
        ),
      )
      .returning({ id: authSessions.id });

    if (!rotated) {
      clearAuthCookies(reply);
      return sendError(reply, 401, "UNAUTHORIZED", "Refresh token inválido ou expirado.");
    }

    setAuthCookies(reply, accessToken, nextRefreshToken, session.rememberMe);
    return reply.code(200).send({ user: userResponse(session) });
  });

  app.get("/auth/me", { preHandler: app.authenticate }, async (request, reply) => {
    const [user] = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(and(eq(users.id, request.user.sub), eq(users.active, true)))
      .limit(1);

    if (!user) return sendError(reply, 401, "UNAUTHORIZED", "Sessão inválida.");
    return reply.code(200).send({ user });
  });
}
