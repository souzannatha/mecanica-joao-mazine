type CustomerContact = {
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
};

function normalizePhone(value: string | null | undefined) {
  return value?.replace(/\D/g, "") ?? "";
}

function normalizeNullableText(value: string | null | undefined) {
  return value?.trim() || null;
}

function normalizeState(value: string | null | undefined) {
  return value?.trim().toUpperCase() || null;
}

export function getQuoteCustomerProfileChanges(
  submitted: CustomerContact,
  baseline: CustomerContact,
  current: CustomerContact,
): CustomerContact {
  const changes: CustomerContact = {};

  if (
    submitted.phone !== undefined &&
    submitted.phone !== null &&
    normalizePhone(submitted.phone) !== normalizePhone(baseline.phone) &&
    normalizePhone(submitted.phone) !== normalizePhone(current.phone)
  ) {
    const digits = normalizePhone(submitted.phone);
    changes.phone =
      digits.length === 11
        ? `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
        : submitted.phone.trim();
  }

  for (const field of ["address", "city"] as const) {
    const value = normalizeNullableText(submitted[field]);
    if (
      submitted[field] !== undefined &&
      value !== normalizeNullableText(baseline[field]) &&
      value !== normalizeNullableText(current[field])
    ) {
      changes[field] = value;
    }
  }

  if (submitted.state !== undefined) {
    const value = normalizeState(submitted.state);
    if (
      value !== normalizeState(baseline.state) &&
      value !== normalizeState(current.state)
    ) {
      changes.state = value;
    }
  }

  return changes;
}
