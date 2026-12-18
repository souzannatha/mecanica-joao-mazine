import { expect, test } from "vitest";
import { calculateQuoteItems } from "../src/lib/quote-money.ts";

test("calculates fractional quantities using integer cents", () => {
  const result = calculateQuoteItems([
    { quantity: 1.25, description: "Peça", unitPrice: 123 },
    { quantity: 2, description: "Serviço", unitPrice: 1000 },
  ]);
  expect(result.items.map((item) => item.total)).toEqual([154, 2000]);
  expect(result.subtotal).toBe(2154);
});

test("keeps a zero-priced quote at zero cents", () => {
  expect(calculateQuoteItems([{ quantity: 1, description: "Cortesia", unitPrice: 0 }]).subtotal).toBe(0);
});

test("rejects totals outside JavaScript's safe integer range", () => {
  expect(() =>
    calculateQuoteItems([{ quantity: 100_000, description: "Item", unitPrice: Number.MAX_SAFE_INTEGER }]),
  ).toThrow(RangeError);
});
