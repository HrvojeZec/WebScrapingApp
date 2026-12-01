import type { ProductSort } from "@storeseeker/shared";

/** Prices change only when the worker crawls, so a minute old list is still right */
export const PRODUCTS_STALE_MS = 60 * 1000;

/** Suggestions come from product names, which change only when the worker crawls */
export const SUGGESTIONS_STALE_MS = 5 * 60 * 1000;

/** Two rows of four on a wide screen */
export const DEALS_HOME_LIMIT = 8;

export const PRODUCT_SORT_LABELS: Record<ProductSort, string> = {
  relevance: "Najrelevantnije",
  price_asc: "Najniža cijena",
  price_desc: "Najviša cijena",
  discount: "Najveće sniženje",
};

export const PRODUCT_CARD_TEXT = {
  toStore: "Pogledaj u trgovini",
  /** Read after the link text, since the store opens in a new tab */
  newTab: "(otvara se u novoj kartici)",
  unavailable: "Trenutno nije dostupno",
} as const;

export const SALE_CHECK_TEXT = {
  real: (discount: string, days: number) => `Stvarno ${discount} prema najnižoj u ${days} dana`,
  inflated: "Napuhana stara cijena",
  /** Read by screen readers for the icon before the label */
  inflatedIcon: "Upozorenje",
  realIcon: "Provjereno",
  reference: (price: string, days: number) =>
    `Najniža cijena u ${days} dana prije akcije: ${price}`,
} as const;
