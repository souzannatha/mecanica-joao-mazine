import { expect, test } from "vitest";
import {
  createCustomerSchema,
  createVehicleSchema,
  updateCustomerSchema,
} from "../src/schemas/customers.ts";

test("customer schema trims names and normalizes state", () => {
  const result = createCustomerSchema.parse({
    name: "  Ana Silva ",
    phone: "(43) 99999-1234",
    state: "pr",
  });
  expect(result.name).toBe("Ana Silva");
  expect(result.state).toBe("PR");
  expect(result.city).toBe("Cornélio Procópio");
  const defaults = createCustomerSchema.parse({
    name: "Ana",
    phone: "(43) 99999-1234",
  });
  expect(defaults.city).toBe("Cornélio Procópio");
  expect(defaults.state).toBe("PR");
  expect(createCustomerSchema.safeParse({ name: "Ana", phone: "43999991234", state: "ZZ" }).success).toBe(false);
});

test("customer schema rejects invalid Brazilian phone numbers", () => {
  expect(createCustomerSchema.safeParse({ name: "Ana", phone: "12345" }).success).toBe(false);
  expect(createCustomerSchema.safeParse({ name: "Ana", phone: "(43) 3524-3965" }).success).toBe(false);
});

test("customer updates require a field and allow clearing optional address fields", () => {
  expect(updateCustomerSchema.safeParse({}).success).toBe(false);
  expect(updateCustomerSchema.parse({ address: null }).address).toBeNull();
});

test("vehicle plates accept old and Mercosul formats and normalize case", () => {
  expect(createVehicleSchema.parse({ car: "Honda Civic", plate: "abc-1234" }).plate).toBe("ABC-1234");
  expect(createVehicleSchema.parse({ car: "Honda Civic", plate: "abc1234" }).plate).toBe("ABC-1234");
  expect(createVehicleSchema.parse({ car: "Honda Civic", plate: "abc1d23" }).plate).toBe("ABC1D23");
  expect(createVehicleSchema.safeParse({ car: "Honda Civic", plate: "BAD-123" }).success).toBe(false);
  expect(createVehicleSchema.safeParse({ car: "   ", plate: "ABC-1234" }).success).toBe(false);
});
