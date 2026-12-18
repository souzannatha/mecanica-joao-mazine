import { expect, test } from "vitest";
import { getQuoteCustomerProfileChanges } from "../src/lib/quote-customer-profile.ts";

test("quote contact edits produce customer profile changes in the registered formats", () => {
  const changes = getQuoteCustomerProfileChanges(
    {
      phone: "(43)99999-5678",
      address: " Rua Nova, 10 ",
      city: "",
      state: "sp",
    },
    {
      phone: "(43) 99999-1234",
      address: "Rua Antiga, 10",
      city: "Cornélio Procópio",
      state: "PR",
    },
    {
      phone: "(43) 99999-1234",
      address: "Rua Antiga, 10",
      city: "Cornélio Procópio",
      state: "PR",
    },
  );

  expect(changes).toEqual({
    phone: "(43) 99999-5678",
    address: "Rua Nova, 10",
    city: null,
    state: "SP",
  });
});

test("saving an unchanged old quote does not restore its stale customer contact snapshot", () => {
  const oldSnapshot = {
    phone: "(43) 99999-1234",
    address: "Rua Antiga, 10",
    city: "Cornélio Procópio",
    state: "PR",
  };
  const currentProfile = {
    phone: "(43) 99999-5678",
    address: "Rua Nova, 10",
    city: "Londrina",
    state: "PR",
  };

  expect(
    getQuoteCustomerProfileChanges(oldSnapshot, oldSnapshot, currentProfile),
  ).toEqual({});
});
