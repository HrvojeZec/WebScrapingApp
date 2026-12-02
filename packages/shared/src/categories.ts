import { z } from "zod";
import { toSearchText } from "./search.js";

export const CORE_CATEGORY_SLUGS = [
  "mobiteli",
  "laptopi",
  "televizori",
  "tableti",
  "slusalice",
] as const;
export type CoreCategorySlug = (typeof CORE_CATEGORY_SLUGS)[number];

// Extras are crawled only once someone adds them; the enum stays static, so a stored slug always
// validates whether or not its category is tracked
export const CATEGORY_SLUGS = [
  ...CORE_CATEGORY_SLUGS,
  "mreza",
  "monitori",
  "pametni-satovi",
  "konzole",
] as const;
export type CategorySlug = (typeof CATEGORY_SLUGS)[number];
export const categorySlugSchema = z.enum(CATEGORY_SLUGS);

export type CategoryInfo = {
  label: string;
  /** Always crawled; the others only when tracked */
  core: boolean;
  /** Lowercase, without diacritics; each matches at the start of a word of the search term */
  keywords: readonly string[];
};

export const CATEGORY_CATALOG: Record<CategorySlug, CategoryInfo> = {
  mobiteli: {
    label: "Mobiteli",
    core: true,
    keywords: ["mobitel", "smartphone", "telefon", "iphone"],
  },
  laptopi: {
    label: "Laptopi",
    core: true,
    keywords: ["laptop", "prijenosnik", "prijenosno racunalo", "notebook", "macbook"],
  },
  televizori: {
    label: "Televizori",
    core: true,
    keywords: ["televizor", "tv", "oled", "qled"],
  },
  tableti: {
    label: "Tableti",
    core: true,
    keywords: ["tablet", "ipad"],
  },
  slusalice: {
    label: "Slušalice",
    core: true,
    keywords: ["slusalic", "headset", "earbuds", "airpods"],
  },
  mreza: {
    label: "Mreža i routeri",
    core: false,
    keywords: [
      "router",
      "ruter",
      "usmjerivac",
      "mesh",
      "wifi",
      "wi-fi",
      "access point",
      "extender",
      "pojacivac",
      "switch",
      "deco",
    ],
  },
  monitori: {
    label: "Monitori",
    core: false,
    keywords: ["monitor"],
  },
  "pametni-satovi": {
    label: "Pametni satovi",
    core: false,
    keywords: ["pametni sat", "smartwatch", "smart watch", "watch"],
  },
  konzole: {
    label: "Igraće konzole",
    core: false,
    keywords: [
      "konzola",
      "konzole",
      "playstation",
      "ps5",
      "xbox",
      "nintendo",
      "switch 2",
      "steam deck",
    ],
  },
};

export const CATEGORY_LABELS = Object.fromEntries(
  CATEGORY_SLUGS.map((slug) => [slug, CATEGORY_CATALOG[slug].label]),
) as Record<CategorySlug, string>;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// A keyword starts a word ("routeri" hits "router"), but never sits inside one ("swatch")
function keywordHits(searchText: string, keywords: readonly string[]): number {
  return keywords.filter((keyword) =>
    new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(keyword)}`, "u").test(searchText),
  ).length;
}

/** `slugs` in catalog order, those with the most keyword hits in `term` first. */
export function rankCategoriesForTerm(
  term: string,
  slugs: readonly CategorySlug[],
): CategorySlug[] {
  return scoreCategories(term, slugs)
    .sort((a, b) => b.hits - a.hits)
    .map(({ slug }) => slug);
}

/** As `rankCategoriesForTerm`, but only the slugs with at least one keyword hit. */
export function categoriesMatchingTerm(
  term: string,
  slugs: readonly CategorySlug[],
): CategorySlug[] {
  return scoreCategories(term, slugs)
    .filter(({ hits }) => hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map(({ slug }) => slug);
}

function scoreCategories(term: string, slugs: readonly CategorySlug[]) {
  const searchText = toSearchText(term);
  return CATEGORY_SLUGS.filter((slug) => slugs.includes(slug)).map((slug) => ({
    slug,
    hits: keywordHits(searchText, CATEGORY_CATALOG[slug].keywords),
  }));
}
