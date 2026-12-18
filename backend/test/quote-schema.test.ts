import { expect, test } from "vitest";
import { createQuoteSchema, patchQuoteSchema, quoteListQuerySchema } from "../src/schemas/quotes.ts";

const validQuote = {
  customerId: "ec4c41b1-f1a2-42e5-b854-df5b0ea04229",
  vehicleId: "ec4c41b1-f1a2-42e5-b854-df5b0ea04230",
  items: [{ quantity: 1, description: "Troca de óleo", unitPrice: 42000 }],
};

test("quote creation defaults notes and uses integer cent values", () => {
  const parsed = createQuoteSchema.parse(validQuote);
  expect(parsed.includeNotes).toBe(false);
  expect(parsed.notes).toBe("");
  expect(parsed.items[0].unitPrice).toBe(42000);
});

test("quote creation requires at least one valid item", () => {
  expect(createQuoteSchema.safeParse({ ...validQuote, items: [] }).success).toBe(false);
  expect(createQuoteSchema.safeParse({
    ...validQuote,
    items: [{ quantity: 0, description: "Item", unitPrice: -1 }],
  }).success).toBe(false);
  expect(createQuoteSchema.safeParse({
    ...validQuote,
    items: [{ quantity: 1.5, description: "Item", unitPrice: 100 }],
  }).success).toBe(false);
});

test("quote PATCH requires at least one field", () => {
  expect(patchQuoteSchema.safeParse({}).success).toBe(false);
  expect(patchQuoteSchema.safeParse({ notes: "Atualizado" }).success).toBe(true);
});

test("quote filters validate date ranges and pagination inputs", () => {
  expect(quoteListQuerySchema.parse({ page: "2", pageSize: "25" }).page).toBe(2);
  expect(quoteListQuerySchema.safeParse({ from: "18-12-2026" }).success).toBe(false);
  expect(quoteListQuerySchema.safeParse({ from: "2026-12-20", to: "2026-12-01" }).success).toBe(false);
});
