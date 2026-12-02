import type { CategorySlug, ShopSlug } from "@storeseeker/shared";
import { emmezetaAdapter } from "./emmezeta/adapter";
import { harveyNormanAdapter } from "./harveynorman/adapter";
import { linksAdapter } from "./links/adapter";
import type { ShopAdapter } from "./types";

export const SHOP_ADAPTERS: Record<ShopSlug, ShopAdapter> = {
  harveynorman: harveyNormanAdapter,
  links: linksAdapter,
  emmezeta: emmezetaAdapter,
};

/** Whether the shop has a listing for at least one of the categories. */
export function sellsAnyOf(slug: ShopSlug, categories: readonly CategorySlug[]): boolean {
  return categories.some((category) => SHOP_ADAPTERS[slug].categories[category] !== undefined);
}
