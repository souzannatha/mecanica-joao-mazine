import { expect, test } from "vitest";
import { loginSchema } from "../src/schemas/auth.ts";

test("login defaults rememberMe to false", () => {
  const result = loginSchema.parse({ email: "owner@example.com", password: "pass" });
  expect(result.rememberMe).toBe(false);
});

test("login rejects empty passwords and invalid emails", () => {
  expect(loginSchema.safeParse({ email: "not-an-email", password: "pass" }).success).toBe(false);
  expect(loginSchema.safeParse({ email: "owner@example.com", password: "" }).success).toBe(false);
});
