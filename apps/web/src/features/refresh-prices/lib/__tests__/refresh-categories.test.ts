import { CORE_CATEGORY_SLUGS, type CategorySlug, type FacetCount } from "@storeseeker/shared";
import { describe, expect, it } from "vitest";
import { refreshCategories, refreshScopeText } from "../refresh-categories";

const CORE: CategorySlug[] = [...CORE_CATEGORY_SLUGS];

describe("refreshCategories", () => {
  it("refreshes the categories the user filtered by", () => {
    expect(refreshCategories(["laptopi"], [{ value: "tableti", count: 3 }], CORE)).toEqual([
      "laptopi",
    ]);
  });

  it("otherwise refreshes the categories the results come from", () => {
    const facets: FacetCount<CategorySlug>[] = [
      { value: "slusalice", count: 12 },
      { value: "mobiteli", count: 0 },
      { value: "tableti", count: 1 },
    ];
    expect(refreshCategories(undefined, facets, CORE)).toEqual(["slusalice", "tableti"]);
  });

  it("refreshes every tracked category when there is nothing to go by", () => {
    expect(refreshCategories(undefined, [], ["mobiteli", "mreza"])).toEqual(["mobiteli", "mreza"]);
    expect(refreshCategories([], [], CORE)).toEqual(CORE);
  });

  // The API refuses a refresh of a category nobody tracks; a hand-typed ?category= can name one
  it("never asks for a category that is not tracked", () => {
    expect(refreshCategories(["mreza", "laptopi"], [], CORE)).toEqual(["laptopi"]);
    expect(refreshCategories(["mreza"], [{ value: "tableti", count: 2 }], CORE)).toEqual([
      "tableti",
    ]);
    expect(refreshCategories(["mreza"], [{ value: "mreza", count: 2 }], CORE)).toEqual(CORE);
  });
});

describe("refreshScopeText", () => {
  it("names the categories a refresh crawls, since it never searches for the term", () => {
    expect(refreshScopeText(["televizori", "mobiteli"], CORE)).toBe(
      "Osvježava kategorije televizori i mobiteli.",
    );
    expect(refreshScopeText(["laptopi"], CORE)).toBe("Osvježava kategoriju laptopi.");
  });

  it("says all categories when it crawls every tracked one", () => {
    expect(refreshScopeText(CORE, CORE)).toBe("Osvježava sve kategorije.");
    expect(refreshScopeText(["mobiteli", "mreza"], ["mobiteli", "mreza"])).toBe(
      "Osvježava sve kategorije.",
    );
  });

  it("names the core five when an extra is tracked too", () => {
    expect(refreshScopeText(CORE, [...CORE, "konzole"])).toBe(
      "Osvježava kategorije mobiteli, laptopi, televizori, tableti i slušalice.",
    );
  });

  it("reads no category as all of them, never an empty list", () => {
    expect(refreshScopeText([], CORE)).toBe("Osvježava sve kategorije.");
  });
});
