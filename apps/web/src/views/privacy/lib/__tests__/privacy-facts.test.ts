import { describe, expect, it } from "vitest";
import { LIMITS } from "@storeseeker/shared";
import {
  linkJobsKeptText,
  linkLifetimeText,
  notificationsKeptText,
  sessionCookieText,
  wishlistLimitText,
} from "../privacy-facts";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

describe("sessionCookieText", () => {
  // The API sets the session cookie and the CSRF cookie together, with the same lifetime
  it("names both sign-in cookies and how long they last", () => {
    expect(sessionCookieText(LIMITS.sessionTtlMs)).toBe(
      "Dva kolačića za prijavu vrijede 7 dana: sesija, nedostupna skriptama, i token zaštite od lažnih zahtjeva.",
    );
  });

  it("uses the Croatian form for the number of days", () => {
    expect(sessionCookieText(DAY_MS)).toContain("vrijede 1 dan:");
    expect(sessionCookieText(2 * DAY_MS)).toContain("vrijede 2 dana:");
  });
});

describe("linkLifetimeText", () => {
  it("says how long each email link works", () => {
    expect(linkLifetimeText(LIMITS.verifyTokenTtlMs, LIMITS.resetTokenTtlMs)).toBe(
      "Poveznica za potvrdu adrese vrijedi 24 sata, a za novu lozinku 1 sat.",
    );
  });

  it("uses the Croatian form for the number of hours", () => {
    expect(linkLifetimeText(5 * HOUR_MS, 2 * HOUR_MS)).toBe(
      "Poveznica za potvrdu adrese vrijedi 5 sati, a za novu lozinku 2 sata.",
    );
  });
});

describe("wishlistLimitText", () => {
  it("says how many products the wishlist holds", () => {
    expect(wishlistLimitText(LIMITS.wishlistMax)).toBe(
      "Na listi želja može biti najviše 20 proizvoda.",
    );
    expect(wishlistLimitText(1)).toBe("Na listi želja može biti najviše 1 proizvod.");
  });
});

describe("notificationsKeptText", () => {
  it("says what a price drop notification holds and how long it is kept", () => {
    expect(notificationsKeptText(LIMITS.notificationTtlDays)).toBe(
      "Obavijesti o padu cijene: proizvod, staru i novu cijenu, ciljnu cijenu u tom trenutku i je li pročitana. Brišu se nakon 90 dana.",
    );
    expect(notificationsKeptText(1)).toContain("nakon 1 dan.");
  });
});

describe("linkJobsKeptText", () => {
  it("says what a pasted link leaves behind and how long the database keeps it", () => {
    expect(linkJobsKeptText(LIMITS.jobTtlDays)).toBe(
      "Poveznice koje zalijepiš pod Po poveznici: poveznicu, je li dohvat uspio i zašto nije. Brišu se nakon 30 dana. Proizvod s te stranice ulazi u zajednički katalog koji vide svi, bez veze s tvojim računom, i ostaje u njemu i kad obrišeš račun.",
    );
    expect(linkJobsKeptText(1)).toContain("nakon 1 dan.");
  });
});
