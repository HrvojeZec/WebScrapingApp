import type { ShopSlug } from "@storeseeker/shared";
import { emmezetaAdapter } from "./emmezeta/adapter";
import { harveyNormanAdapter } from "./harveynorman/adapter";
import { linksAdapter } from "./links/adapter";
import type { ShopAdapter } from "./types";

export const SHOP_ADAPTERS: Record<ShopSlug, ShopAdapter> = {
  harveynorman: harveyNormanAdapter,
  links: linksAdapter,
  emmezeta: emmezetaAdapter,
};
