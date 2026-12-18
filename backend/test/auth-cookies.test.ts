import { afterAll, expect, test } from "vitest";

process.env.NODE_ENV = "dev";
process.env.ACCESS_TOKEN_SECRET ??= "test-only-access-token-secret-at-least-32-characters";
process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5432/test";
process.env.CORS_ORIGINS = "";

const { app } = await import("../src/app.ts");

test("refresh without a cookie rejects and clears both auth cookies", async () => {
  const response = await app.inject({
    method: "POST",
    url: "/api/v1/auth/refresh",
  });

  expect(response.statusCode).toBe(401);
  const setCookies = response.headers["set-cookie"];
  const cookies = Array.isArray(setCookies) ? setCookies : [setCookies];

  expect(cookies).toHaveLength(2);
  expect(cookies.join("\n")).toMatch(/accessToken=.*Path=\/api\/v1/i);
  expect(cookies.join("\n")).toMatch(/refreshToken=.*Path=\/api\/v1\/auth/i);
  expect(cookies.join("\n")).toMatch(/HttpOnly/i);
  expect(cookies.join("\n")).toMatch(/SameSite=Lax/i);
});

afterAll(async () => {
  await app.close();
});
