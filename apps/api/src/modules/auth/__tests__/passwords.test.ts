import { describe, expect, test } from "vitest";
import { hashPassword, verifyPassword } from "../passwords";

describe("passwords", () => {
  test("hashes with bcrypt and verifies only the right password", async () => {
    const hash = await hashPassword("Lozinka123");
    expect(hash.startsWith("$2")).toBe(true);
    expect(hash).not.toContain("Lozinka123");
    expect(await verifyPassword("Lozinka123", hash)).toBe(true);
    expect(await verifyPassword("Lozinka124", hash)).toBe(false);
  });

  test("a missing account never matches", async () => {
    expect(await verifyPassword("Lozinka123", null)).toBe(false);
  });
});
