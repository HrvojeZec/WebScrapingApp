import { describe, expect, test } from "vitest";
import {
  authTokenSchema,
  deleteAccountBodySchema,
  EMAIL_LINK_PATHS,
  emailSchema,
  forgotPasswordBodySchema,
  loginBodySchema,
  newPasswordSchema,
  preferencesBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
  tokenBodySchema,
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

describe("one-time link schemas", () => {
  const TOKEN = "0123456789abcdef".repeat(4);

  test("a token is 64 lowercase hex characters", () => {
    expect(authTokenSchema.safeParse(TOKEN).success).toBe(true);
    for (const bad of [TOKEN.toUpperCase(), TOKEN.slice(1), `${TOKEN}0`, "x".repeat(64)]) {
      expect(firstMessage(authTokenSchema.safeParse(bad))).toBe(
        "Poveznica nije ispravna ili je istekla.",
      );
    }
  });

  test("the token body holds only the token", () => {
    expect(tokenBodySchema.parse({ token: TOKEN })).toEqual({ token: TOKEN });
    expect(tokenBodySchema.safeParse({}).success).toBe(false);
  });

  test("a forgotten password normalizes the address", () => {
    expect(forgotPasswordBodySchema.parse({ email: " Ana@Example.COM " })).toEqual({
      email: "ana@example.com",
    });
  });

  test("a new password follows the registration rules", () => {
    expect(
      resetPasswordBodySchema.safeParse({ token: TOKEN, password: "Lozinka123" }).success,
    ).toBe(true);
    expect(
      firstMessage(resetPasswordBodySchema.safeParse({ token: TOKEN, password: "kratka" })),
    ).toBe("Lozinka mora imati barem 8 znakova.");
  });

  test("the email links point at the web pages", () => {
    expect(EMAIL_LINK_PATHS).toEqual({
      verifyEmail: "/potvrda-emaila",
      resetPassword: "/nova-lozinka",
      product: "/proizvod",
      account: "/racun",
    });
  });
});

describe("preferencesBodySchema", () => {
  test("takes emailAlerts as a boolean", () => {
    expect(preferencesBodySchema.parse({ emailAlerts: false })).toEqual({ emailAlerts: false });
    expect(preferencesBodySchema.parse({ emailAlerts: true })).toEqual({ emailAlerts: true });
  });

  test("rejects a missing or non-boolean value and any extra field", () => {
    expect(preferencesBodySchema.safeParse({}).success).toBe(false);
    expect(preferencesBodySchema.safeParse({ emailAlerts: "no" }).success).toBe(false);
    expect(preferencesBodySchema.safeParse({ emailAlerts: true, email: "x@y.hr" }).success).toBe(
      false,
    );
  });
});
