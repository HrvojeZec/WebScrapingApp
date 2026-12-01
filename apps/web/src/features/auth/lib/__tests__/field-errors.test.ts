import { LIMITS, registerBodySchema } from "@storeseeker/shared";
import { describe, expect, it } from "vitest";
import { fieldErrors } from "../field-errors";

describe("fieldErrors", () => {
  it("gives the shared schema's message for each invalid field", () => {
    expect(fieldErrors(registerBodySchema, { email: "a@", password: "kratka" })).toEqual({
      email: "Upiši ispravnu e-mail adresu.",
      password: `Lozinka mora imati barem ${LIMITS.passwordMinLength} znakova.`,
    });
  });

  it("gives nothing for valid values", () => {
    expect(
      fieldErrors(registerBodySchema, { email: "ana@example.com", password: "dovoljno-duga" }),
    ).toEqual({});
  });
});
