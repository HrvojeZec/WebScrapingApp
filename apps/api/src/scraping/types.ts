/** One product as a store adapter parses it from a category listing. */
export type ParsedProduct = {
  externalId: string;
  title: string;
  url: string;
  imageUrl: string | null;
  priceCents: number;
  regularPriceCents: number | null;
  available: boolean;
  /** Only when the listing shows it; the product page has it more often (ProductPage) */
  ean?: string;
};

/** What a product page says right now; the listing stays the source of the title and image. */
export type ProductPage = {
  priceCents: number;
  /** Null unless higher than priceCents */
  regularPriceCents: number | null;
  available: boolean;
  /** Only after normalizeEan */
  ean?: string;
};

/** A product page read on its own (a pasted link): what the listing would say, and the price. */
export type ProductDetails = ProductPage & {
  /** Equal to the listing's externalId, so a later crawl updates the same product */
  externalId: string;
  title: string;
  imageUrl: string | null;
};
