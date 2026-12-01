import { describe, expect, it } from "vitest";
import { ROUTES } from "@/shared/constants/routes";
import { returnPathFrom, safeNextPath } from "../safe-next-path";

describe("safeNextPath", () => {
  it("keeps a path on this site with its query and hash", () => {
    expect(safeNextPath("/pretraga?q=tv")).toBe("/pretraga?q=tv");
    expect(safeNextPath("/proizvod/abc#x")).toBe("/proizvod/abc#x");
  });

  it("goes home without a path", () => {
    expect(safeNextPath(null)).toBe(ROUTES.home);
    expect(safeNextPath("")).toBe(ROUTES.home);
  });

  it.each([
    "//evil.example",
    "https://evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "pretraga",
    // Browsers drop tabs and newlines from URLs, which would turn this into //evil.example
    "/\t/evil.example",
    // Dot segments pass the raw checks, and the parser then turns them into //evil.example
    "/.//evil.example",
    "/a/..//evil.example",
    "/%2e//evil.example",
  ])("goes home instead of leaving the site for %j", (next) => {
    expect(safeNextPath(next)).toBe(ROUTES.home);
  });

  it("goes home instead of back to the sign-in pages", () => {
    expect(safeNextPath("/prijava?next=/x")).toBe(ROUTES.home);
    expect(safeNextPath("/registracija")).toBe(ROUTES.home);
  });

  it("knows the sign-in pages however the router matches them", () => {
    expect(safeNextPath("/prijava/")).toBe(ROUTES.home);
    expect(safeNextPath("/Registracija")).toBe(ROUTES.home);
  });
});

describe("returnPathFrom", () => {
  it("returns to the page the visitor is on", () => {
    expect(returnPathFrom({ pathname: "/pretraga", search: "?q=tv", hash: "#r" })).toBe(
      "/pretraga?q=tv#r",
    );
  });

  it("keeps the page to return to while on a sign-in page", () => {
    expect(
      returnPathFrom({ pathname: "/registracija", search: "?next=%2Fproizvod%2Fa", hash: "" }),
    ).toBe("/proizvod/a");
    expect(returnPathFrom({ pathname: "/prijava", search: "", hash: "" })).toBe(ROUTES.home);
    expect(returnPathFrom({ pathname: "/Prijava/", search: "?next=%2Fpretraga", hash: "" })).toBe(
      "/pretraga",
    );
  });
});
