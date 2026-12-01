import { describe, expect, test } from "vitest";
import { resetPasswordMessage, verifyEmailMessage } from "../templates";

const TO = "ana@example.com";
const VERIFY_LINK = `http://localhost:5173/potvrda-emaila?token=${"a".repeat(64)}`;
const RESET_LINK = `http://localhost:5173/nova-lozinka?token=${"b".repeat(64)}`;

describe("email templates", () => {
  test("the verification message holds the link in the text and in an href", () => {
    const message = verifyEmailMessage(TO, VERIFY_LINK);
    expect(message.to).toBe(TO);
    expect(message.subject).toBe("Potvrdi e-mail adresu za StoreSeeker");
    expect(message.text).toContain(VERIFY_LINK);
    expect(message.html).toContain(`href="${VERIFY_LINK}"`);
    expect(message.text).toContain("vrijedi 24 sata");
    expect(message.html).toContain("vrijedi 24 sata");
  });

  test("the password reset message holds the link in the text and in an href", () => {
    const message = resetPasswordMessage(TO, RESET_LINK);
    expect(message.to).toBe(TO);
    expect(message.subject).toBe("Nova lozinka za StoreSeeker");
    expect(message.text).toContain(RESET_LINK);
    expect(message.html).toContain(`href="${RESET_LINK}"`);
    expect(message.text).toContain("vrijedi 1 sat");
    expect(message.html).toContain("vrijedi 1 sat");
  });

  test("the html escapes the ampersand of a link with several parameters", () => {
    const link = "http://localhost:5173/nova-lozinka?token=abc&x=1";
    expect(resetPasswordMessage(TO, link).html).toContain(
      'href="http://localhost:5173/nova-lozinka?token=abc&amp;x=1"',
    );
  });
});
