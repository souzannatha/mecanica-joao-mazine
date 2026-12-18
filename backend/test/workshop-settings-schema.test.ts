import { expect, test } from "vitest";
import {
  partialWorkshopSettingsSchema,
  workshopSettingsSchema,
} from "../src/schemas/workshop-settings.ts";

const workshopSettings = {
  workshopName: "Oficina",
  taxId: "00.000.000/0000-00",
  email: "oficina@example.com",
  phone: "(43) 3524-3965",
  whatsapp: "(43) 99959-0116",
  street: "Rua Francisco Morato",
  streetNumber: "205",
  neighborhood: "Centro",
  city: "Cornélio Procópio",
  state: "pr",
  pixKey: "00.000.000/0000-00",
  beneficiary: "Beneficiário",
};

test("workshop profile requires all fields and normalizes state", () => {
  const result = workshopSettingsSchema.parse(workshopSettings);
  expect(result.state).toBe("PR");
  expect(workshopSettingsSchema.safeParse({}).success).toBe(false);
});

test("partial workshop updates require at least one valid field", () => {
  expect(partialWorkshopSettingsSchema.parse({ city: "Londrina" }).city).toBe("Londrina");
  expect(partialWorkshopSettingsSchema.safeParse({}).success).toBe(false);
});
