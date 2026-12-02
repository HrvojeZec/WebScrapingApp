import { describe, expect, it } from "vitest";
import { LIMITS } from "@storeseeker/shared";
import {
  botUserAgentText,
  categoryCatalogText,
  linkedProductsText,
  refreshCooldownText,
  refreshesPerHourText,
  requestIntervalText,
} from "../collection-facts";

describe("requestIntervalText", () => {
  // The queue spaces page loads; a browser page also loads the shop's own scripts
  it("says the shop's page limit in seconds", () => {
    expect(requestIntervalText(LIMITS.requestIntervalMs)).toBe(
      "najviše jednu stranicu svakih 5 sekundi po trgovini",
    );
  });

  it("uses the Croatian form for the number", () => {
    expect(requestIntervalText(1_000)).toBe("najviše jednu stranicu svake sekunde po trgovini");
    expect(requestIntervalText(2_000)).toBe("najviše jednu stranicu svake 2 sekunde po trgovini");
  });
});

describe("refreshCooldownText", () => {
  // A refresh is skipped only when every shop crawled the category within this window
  it("says the window in which a crawl counts as fresh", () => {
    expect(refreshCooldownText(LIMITS.refreshCooldownMs)).toBe("unutar 30 minuta");
    expect(refreshCooldownText(2 * 60_000)).toBe("unutar 2 minute");
    expect(refreshCooldownText(60_000)).toBe("unutar minute");
  });
});

describe("refreshesPerHourText", () => {
  it("says how many refreshes one IP address gets per hour", () => {
    expect(refreshesPerHourText(LIMITS.refreshesPerIpPerHour)).toBe("najviše 3 puta na sat");
    expect(refreshesPerHourText(1)).toBe("najviše jednom na sat");
  });
});

describe("botUserAgentText", () => {
  it("names the bot and links the repository, without a version", () => {
    expect(botUserAgentText()).toBe(
      "StoreSeekerBot (+https://github.com/HrvojeZec/WebScrapingApp)",
    );
  });
});

describe("categoryCatalogText", () => {
  // Read from the catalog, so a new category cannot leave the page behind
  it("names the core categories and the ones crawled only once someone adds them", () => {
    expect(categoryCatalogText()).toBe(
      "Uvijek obilazi kategorije mobiteli, laptopi, televizori, tableti i slušalice. Kategorije mreža i routeri, monitori, pametni satovi i igraće konzole obilazi tek kad ih prijavljeni korisnik doda u praćenje, a od tada za sve korisnike.",
    );
  });
});

describe("linkedProductsText", () => {
  it("says a pasted link is read at once and with the wishlists, and how long it stays in search", () => {
    expect(linkedProductsText(LIMITS.linkProductStaleDays)).toBe(
      "Stranicu proizvoda koju prijavljeni korisnik zalijepi na listu želja otvara odmah, uz ista pravila, a poslije je provjerava kao i ostale proizvode s lista želja. Takav proizvod, dok nije ni u jednoj kategoriji koju obilazi, ostaje u pretrazi 7 dana od zadnje potvrđene cijene, a cijenu mu potvrđuje i provjera lista želja. Na listi želja i svojoj stranici je uvijek.",
    );
    expect(linkedProductsText(1)).toContain("u pretrazi 1 dan od");
  });
});
