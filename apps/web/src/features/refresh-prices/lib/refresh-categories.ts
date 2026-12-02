import { CATEGORY_LABELS, type CategorySlug, type FacetCount } from "@storeseeker/shared";
import { formatList } from "@/shared/lib/format";
import { REFRESH_TEXT } from "../model/constants";

/**
 * The categories a refresh asks the worker for: the ones the user filtered by, else the ones the
 * results come from, else every tracked one. A search term alone cannot be crawled (robots.txt of the
 * shops forbids their search pages), so the refresh crawls whole categories. The API refuses an
 * untracked category, which a hand-typed `?category=` or an old product can still bring.
 */
export function refreshCategories(
  filter: CategorySlug[] | undefined,
  facets: FacetCount<CategorySlug>[],
  tracked: readonly CategorySlug[],
): CategorySlug[] {
  const isTracked = (slug: CategorySlug) => tracked.includes(slug);
  const filtered = (filter ?? []).filter(isTracked);
  if (filtered.length > 0) return filtered;
  const found = facets
    .filter((facet) => facet.count > 0 && isTracked(facet.value))
    .map((facet) => facet.value);
  return found.length > 0 ? found : [...tracked];
}

/** What the button crawls, said next to it, so it is not taken for a search of the term. */
export function refreshScopeText(
  categories: CategorySlug[],
  tracked: readonly CategorySlug[],
): string {
  // No category means all of them, as refreshCategories reads it
  const all = tracked.every((slug) => categories.includes(slug));
  if (categories.length === 0 || all) return REFRESH_TEXT.scopeAll;
  const names = formatList(categories.map((slug) => CATEGORY_LABELS[slug].toLocaleLowerCase("hr")));
  return categories.length === 1 ? REFRESH_TEXT.scopeOne(names) : REFRESH_TEXT.scopeMany(names);
}
