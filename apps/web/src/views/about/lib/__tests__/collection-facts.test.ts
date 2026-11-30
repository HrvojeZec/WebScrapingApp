import { describe, expect, it } from "vitest";
import { LIMITS } from "@storeseeker/shared";
import { botUserAgentText, refreshCooldownText, requestIntervalText } from "../collection-facts";

describe("requestIntervalText", () => {
  it("says the shop's request limit in seconds", () => {
    expect(requestIntervalText(LIMITS.requestIntervalMs)).toBe(
      "najviše jedan zahtjev svakih 5 sekundi po trgovini",
    );
  });

  it("uses the Croatian form for the number", () => {
    expect(requestIntervalText(1_000)).toBe("najviše jedan zahtjev svake sekunde po trgovini");
    expect(requestIntervalText(2_000)).toBe("najviše jedan zahtjev svake 2 sekunde po trgovini");
  });
});

describe("refreshCooldownText", () => {
  it("says how often a category can be refreshed", () => {
    expect(refreshCooldownText(LIMITS.refreshCooldownMs)).toBe(
      "najviše jednom u 30 minuta po kategoriji",
    );
    expect(refreshCooldownText(2 * 60_000)).toBe("najviše jednom u 2 minute po kategoriji");
  });
});

describe("botUserAgentText", () => {
  it("names the bot and links the repository, without a version", () => {
    expect(botUserAgentText()).toBe(
      "StoreSeekerBot (+https://github.com/HrvojeZec/WebScrapingApp)",
    );
  });
});
