import { describe, expect, it } from "vitest";
import { tokenFromSearch } from "../token-from-search";

const TOKEN = "a1".repeat(32);

describe("tokenFromSearch", () => {
  it("reads the token of an email link", () => {
    expect(tokenFromSearch(`?token=${TOKEN}`)).toBe(TOKEN);
    expect(tokenFromSearch(`token=${TOKEN}&utm=mail`)).toBe(TOKEN);
  });

  // The page shows "nije ispravna" at once instead of sending a token the API would refuse
  it("gives null for a token the API would refuse", () => {
    expect(tokenFromSearch(`?token=${TOKEN.slice(1)}`)).toBeNull();
    expect(tokenFromSearch(`?token=${TOKEN.toUpperCase()}`)).toBeNull();
    expect(tokenFromSearch(`?token=${TOKEN}0`)).toBeNull();
  });

  it("gives null without a token", () => {
    expect(tokenFromSearch("")).toBeNull();
    expect(tokenFromSearch("?token=")).toBeNull();
    expect(tokenFromSearch("?next=/racun")).toBeNull();
  });

  // Which of two tokens the user meant is a guess, so neither is sent
  it("gives null for two tokens", () => {
    expect(tokenFromSearch(`?token=${TOKEN}&token=${TOKEN}`)).toBeNull();
  });
});
