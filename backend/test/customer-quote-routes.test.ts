import { afterAll, expect, test } from "vitest";

process.env.NODE_ENV = "dev";
process.env.ACCESS_TOKEN_SECRET ??= "test-only-access-token-secret-at-least-32-characters";
process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5432/test";
process.env.CORS_ORIGINS = "";

const { app } = await import("../src/app.ts");

test("customer and quote routes require authentication", async () => {
  const customerResponse = await app.inject({ method: "GET", url: "/api/v1/customers" });
  const quoteResponse = await app.inject({ method: "GET", url: "/api/v1/quotes" });

  expect(customerResponse.statusCode).toBe(401);
  expect(quoteResponse.statusCode).toBe(401);
});

afterAll(async () => {
  await app.close();
});
