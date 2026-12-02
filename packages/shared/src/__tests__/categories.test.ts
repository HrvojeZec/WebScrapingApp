import { describe, expect, test } from "vitest";
import {
  CATEGORY_CATALOG,
  CATEGORY_LABELS,
  CATEGORY_SLUGS,
  CORE_CATEGORY_SLUGS,
  DEMO_STORE_SLUGS,
  SHOP_SLUGS,
  STORE_SLUGS,
  categoriesMatchingTerm,
  categorySlugSchema,
  rankCategoriesForTerm,
  shopSlugSchema,
  storeSlugSchema,
  toSearchText,
  type CategorySlug,
} from "../index.js";

const EXTRAS: CategorySlug[] = CATEGORY_SLUGS.filter((slug) => !CATEGORY_CATALOG[slug].core);

describe("CATEGORY_CATALOG", () => {
  test("core categories are the five of v0.3, in order", () => {
    expect(CORE_CATEGORY_SLUGS).toEqual([
      "mobiteli",
      "laptopi",
      "televizori",
      "tableti",
      "slusalice",
    ]);
    expect(CATEGORY_SLUGS.slice(0, CORE_CATEGORY_SLUGS.length)).toEqual([...CORE_CATEGORY_SLUGS]);
  });

  test("the extras are the four approved after the spike", () => {
    expect(EXTRAS).toEqual(["mreza", "monitori", "pametni-satovi", "konzole"]);
  });

  test("every slug has a label and keywords", () => {
    expect(Object.keys(CATEGORY_CATALOG).sort()).toEqual([...CATEGORY_SLUGS].sort());
    for (const slug of CATEGORY_SLUGS) {
      const { label, keywords } = CATEGORY_CATALOG[slug];
      expect(label, slug).not.toBe("");
      expect(CATEGORY_LABELS[slug]).toBe(label);
      expect(keywords.length, slug).toBeGreaterThan(0);
      // Keywords are matched against a diacritic-free, lowercase term
      for (const keyword of keywords) expect(keyword).toBe(toSearchText(keyword));
    }
  });
});

describe("rankCategoriesForTerm", () => {
  test("ranks the category whose keyword is in the term first", () => {
    expect(rankCategoriesForTerm("TP-Link Deco X10 mesh", EXTRAS)[0]).toBe("mreza");
    expect(rankCategoriesForTerm("Dell monitor 27", EXTRAS)[0]).toBe("monitori");
  });

  test("matches a term with diacritics and capitals", () => {
    expect(rankCategoriesForTerm("Bežični USMJERIVAČ", EXTRAS)[0]).toBe("mreza");
    expect(rankCategoriesForTerm("Igraća KONZOLA", EXTRAS)[0]).toBe("konzole");
  });

  test("more keyword hits rank higher", () => {
    // "switch" is a network keyword, but "nintendo" and "switch 2" are two console hits
    expect(rankCategoriesForTerm("Nintendo Switch 2", EXTRAS)[0]).toBe("konzole");
    expect(rankCategoriesForTerm("TP-Link switch", EXTRAS)[0]).toBe("mreza");
  });

  test("a keyword matches at the start of a word, not inside one", () => {
    expect(rankCategoriesForTerm("pametni satovi", EXTRAS)[0]).toBe("pametni-satovi");
    expect(rankCategoriesForTerm("routeri", EXTRAS)[0]).toBe("mreza");
    expect(rankCategoriesForTerm("swatch", EXTRAS)).toEqual(EXTRAS);
  });

  test("keeps catalog order without a match", () => {
    expect(rankCategoriesForTerm("hladnjak", EXTRAS)).toEqual(EXTRAS);
    expect(rankCategoriesForTerm("hladnjak", ["konzole", "mreza"])).toEqual(["mreza", "konzole"]);
  });

  test("returns only the slugs it was given, each once", () => {
    expect(rankCategoriesForTerm("monitor", ["konzole", "monitori", "konzole"])).toEqual([
      "monitori",
      "konzole",
    ]);
  });
});

describe("categoriesMatchingTerm", () => {
  test("keeps only the categories a keyword of the term names, best first", () => {
    expect(categoriesMatchingTerm("Nintendo Switch 2", EXTRAS)).toEqual(["konzole", "mreza"]);
    expect(categoriesMatchingTerm("PlayStation Portal", EXTRAS)).toEqual(["konzole"]);
  });

  test("is empty when no keyword matches", () => {
    expect(categoriesMatchingTerm("hladnjak", EXTRAS)).toEqual([]);
    expect(categoriesMatchingTerm("swatch", EXTRAS)).toEqual([]);
  });

  test("looks only at the slugs it was given", () => {
    expect(categoriesMatchingTerm("Dell monitor", ["konzole", "mreza"])).toEqual([]);
  });
});

describe("CATEGORY_LABELS", () => {
  test("has a label for every category slug", () => {
    expect(Object.keys(CATEGORY_LABELS).sort()).toEqual([...CATEGORY_SLUGS].sort());
    for (const slug of CATEGORY_SLUGS) expect(CATEGORY_LABELS[slug]).not.toBe("");
  });

  test("labels headphones with the Croatian letter", () => {
    expect(CATEGORY_LABELS.slusalice).toBe("Slušalice");
  });

  test("categorySlugSchema rejects an unknown category", () => {
    expect(categorySlugSchema.safeParse("hladnjaci").success).toBe(false);
  });
});

describe("store slugs", () => {
  test("STORE_SLUGS holds every shop and every demo store", () => {
    expect([...STORE_SLUGS].sort()).toEqual([...SHOP_SLUGS, ...DEMO_STORE_SLUGS].sort());
  });

  test("a demo store is a store but not a shop", () => {
    expect(storeSlugSchema.safeParse("demo-a").success).toBe(true);
    expect(shopSlugSchema.safeParse("demo-a").success).toBe(false);
    expect(shopSlugSchema.safeParse("harveynorman").success).toBe(true);
  });
});
