import {
  CATEGORY_LABELS,
  CORE_CATEGORY_SLUGS,
  type CategorySlug,
  type FacetCount,
} from "@storeseeker/shared";
import { formatList } from "@/shared/lib/format";
import { REFRESH_TEXT } from "../model/constants";

/**
 * The categories a refresh asks the worker for: the ones the user filtered by, else the ones the
 * results come from, else every tracked one. A search term alone cannot be crawled (robots.txt of the
 * shops forbids their search pages), so the refresh crawls whole categories.
 */
export function refreshCategories(
  filter: CategorySlug[] | undefined,
  facets: FacetCount<CategorySlug>[],
): CategorySlug[] {
  if (filter && filter.length > 0) return filter;
  const found = facets.filter((facet) => facet.count > 0).map((facet) => facet.value);
  return found.length > 0 ? found : [...CORE_CATEGORY_SLUGS];
}

/** What the button crawls, said next to it, so it is not taken for a search of the term. */
export function refreshScopeText(categories: CategorySlug[]): string {
  // No category means all of them, as refreshCategories reads it
  if (categories.length === 0 || categories.length === CORE_CATEGORY_SLUGS.length) {
    return REFRESH_TEXT.scopeAll;
  }
  const names = formatList(categories.map((slug) => CATEGORY_LABELS[slug].toLocaleLowerCase("hr")));
  return categories.length === 1 ? REFRESH_TEXT.scopeOne(names) : REFRESH_TEXT.scopeMany(names);
}
