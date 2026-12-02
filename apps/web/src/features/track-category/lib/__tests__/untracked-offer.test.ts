import { CATEGORY_LABELS, type CategoryDto, type CategorySlug } from "@storeseeker/shared";
import { describe, expect, it } from "vitest";
import { untrackedOffer } from "../untracked-offer";

const category = (slug: CategorySlug, tracked: boolean, shops = ["links"]): CategoryDto => ({
  slug,
  label: CATEGORY_LABELS[slug],
  tracked,
  shops: shops as CategoryDto["shops"],
  productCount: 0,
});

const CATALOG: CategoryDto[] = [
  category("mobiteli", true),
  category("televizori", true),
  category("mreza", false),
  category("monitori", false),
  category("pametni-satovi", false),
  category("konzole", false),
];

describe("untrackedOffer", () => {
  it("offers only the best untracked match for the term", () => {
    expect(untrackedOffer("TP-Link Deco mesh", CATALOG)).toEqual(["mreza"]);
    expect(untrackedOffer("Nintendo Switch 2", CATALOG)).toEqual(["konzole"]);
  });

  it("offers every untracked category when the term names none", () => {
    expect(untrackedOffer("hladnjak", CATALOG)).toEqual([
      "mreza",
      "monitori",
      "pametni-satovi",
      "konzole",
    ]);
    expect(untrackedOffer(undefined, CATALOG)).toHaveLength(4);
  });

  it("is empty when every category is tracked", () => {
    const allTracked = CATALOG.map((row) => ({ ...row, tracked: true }));
    expect(untrackedOffer("monitor", allTracked)).toEqual([]);
    expect(untrackedOffer("hladnjak", allTracked)).toEqual([]);
  });

  // A term of a tracked category found nothing in it, so adding that one would not help
  it("matches only untracked categories, else offers them all", () => {
    const monitorsTracked = CATALOG.map((row) =>
      row.slug === "monitori" ? { ...row, tracked: true } : row,
    );
    expect(untrackedOffer("Dell monitor", monitorsTracked)).toEqual([
      "mreza",
      "pametni-satovi",
      "konzole",
    ]);
  });

  // The API answers 409 no_shops for those, so the button could only fail
  it("leaves out a category no enabled shop sells", () => {
    const noShop = CATALOG.map((row) => (row.slug === "mreza" ? { ...row, shops: [] } : row));
    expect(untrackedOffer("router", noShop)).toEqual(["monitori", "pametni-satovi", "konzole"]);
  });
});
