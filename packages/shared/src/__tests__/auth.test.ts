import { describe, expect, test } from "vitest";
import {
  deleteAccountBodySchema,
  emailSchema,
  loginBodySchema,
  newPasswordSchema,
  registerBodySchema,
} from "../index.js";

const firstMessage = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues[0]?.message;

describe("emailSchema", () => {
  test("trims and lowercases the address", () => {
    expect(emailSchema.parse(" Ana@Example.COM ")).toBe("ana@example.com");
  });

  test("rejects an incomplete address", () => {
    expect(firstMessage(emailSchema.safeParse("ana@"))).toBe("Upiši ispravnu e-mail adresu.");
  });

  test("rejects an address longer than 254 characters", () => {
    expect(emailSchema.safeParse(`${"a".repeat(64)}@${"b".repeat(186)}.com`).success).toBe(false);
  });
});

describe("newPasswordSchema", () => {
  test("rejects 7 characters", () => {
    expect(firstMessage(newPasswordSchema.safeParse("1234567"))).toBe(
      "Lozinka mora imati barem 8 znakova.",
    );
  });

  test("rejects 74 bytes and says letters like č count twice", () => {
    const message = firstMessage(newPasswordSchema.safeParse("č".repeat(37)));
    expect(message).toContain("č");
    expect(message).toMatch(/dvostruko/);
  });

  test("accepts 72 bytes", () => {
    expect(newPasswordSchema.safeParse("a".repeat(72)).success).toBe(true);
  });
});

describe("body schemas", () => {
  test("registration normalizes the address and checks the password", () => {
    expect(
      registerBodySchema.parse({ email: " Ana@Example.COM ", password: "Lozinka123" }),
    ).toEqual({ email: "ana@example.com", password: "Lozinka123" });
    expect(
      registerBodySchema.safeParse({ email: "ana@example.com", password: "kratka" }).success,
    ).toBe(false);
  });

  test("sign-in accepts any non-empty password, so old rules never lock anyone out", () => {
    expect(loginBodySchema.safeParse({ email: "ana@example.com", password: "x" }).success).toBe(
      true,
    );
    expect(
      firstMessage(loginBodySchema.safeParse({ email: "ana@example.com", password: "" })),
    ).toBe("Upiši lozinku.");
  });

  test("account deletion asks for the password", () => {
    expect(firstMessage(deleteAccountBodySchema.safeParse({ password: "" }))).toBe(
      "Upiši lozinku.",
    );
  });
});
