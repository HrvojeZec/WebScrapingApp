import { categoriesMatchingTerm, type CategoryDto, type CategorySlug } from "@storeseeker/shared";

/**
 * The categories an empty search offers to add: the untracked one the term names best, else every
 * untracked one. A category no enabled shop sells is left out, since the API refuses to add it.
 */
export function untrackedOffer(
  term: string | undefined,
  categories: CategoryDto[],
): CategorySlug[] {
  const untracked = categories
    .filter((category) => !category.tracked && category.shops.length > 0)
    .map((category) => category.slug);
  const [best] = term ? categoriesMatchingTerm(term, untracked) : [];
  return best ? [best] : untracked;
}
