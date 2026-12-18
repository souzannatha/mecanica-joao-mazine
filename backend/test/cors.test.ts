import { afterAll, expect, test } from "vitest";

process.env.NODE_ENV = "dev";
process.env.ACCESS_TOKEN_SECRET ??= "test-only-access-token-secret-at-least-32-characters";
process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5432/test";
process.env.CORS_ORIGINS = "";

const { app } = await import("../src/app.ts");

test("CORS accepts the local Vite origin and authorization preflight", async () => {
  const response = await app.inject({
    method: "OPTIONS",
    url: "/api/v1/auth/login",
    headers: {
      origin: "http://localhost:5173",
      "access-control-request-method": "POST",
      "access-control-request-headers": "authorization,content-type",
    },
  });

  expect(response.statusCode).toBe(204);
  expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  expect(String(response.headers["access-control-allow-headers"])).toMatch(/Authorization/i);
  expect(String(response.headers["access-control-allow-headers"])).toMatch(/Content-Type/i);
});

test("CORS does not allow unconfigured origins", async () => {
  const response = await app.inject({
    method: "GET",
    url: "/api/v1/health",
    headers: {
      origin: "https://untrusted.example",
    },
  });

  expect(response.statusCode).toBe(200);
  expect(response.headers["access-control-allow-origin"]).toBeUndefined();
});

afterAll(async () => {
  await app.close();
});
