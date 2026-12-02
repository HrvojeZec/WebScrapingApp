import { CATEGORY_CATALOG, type CategoryDto, type CategorySlug } from "@storeseeker/shared";

export function toCategoryDto(
  slug: CategorySlug,
  state: Pick<CategoryDto, "tracked" | "shops" | "productCount">,
): CategoryDto {
  return { slug, label: CATEGORY_CATALOG[slug].label, ...state };
}
