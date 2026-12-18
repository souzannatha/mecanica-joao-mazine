export type QuoteItemInput = {
  quantity: number;
  description: string;
  unitPrice: number;
};

export function calculateQuoteItems(items: QuoteItemInput[]) {
  const calculated = items.map((item) => {
    const quantityMilli = BigInt(Math.round(item.quantity * 1000));
    const total = (BigInt(item.unitPrice) * quantityMilli + 500n) / 1000n;
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new RangeError("O total do item excede o limite permitido.");
    }
    return { ...item, total: Number(total) };
  });
  const subtotal = calculated.reduce((sum, item) => sum + BigInt(item.total), 0n);
  if (subtotal > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError("O total do orçamento excede o limite permitido.");
  }
  return { items: calculated, subtotal: Number(subtotal) };
}
