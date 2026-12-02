import type { ProductDto, WishlistDto, WishlistItemDto } from "@storeseeker/shared";

export const product = (id: string, overrides: Partial<ProductDto> = {}): ProductDto => ({
  id,
  storeSlug: "demo-a",
  storeName: "Demo trgovina A",
  title: "Telefon",
  url: `https://example.com/${id}`,
  imageUrl: null,
  priceCents: 100000,
  regularPriceCents: null,
  discountPercent: 0,
  currency: "EUR",
  available: true,
  categories: ["mobiteli"],
  lastSeenAt: "2026-12-01T10:00:00Z",
  ...overrides,
});

export const item = (
  id: string,
  overrides: Partial<Omit<WishlistItemDto, "product">> & { product?: Partial<ProductDto> } = {},
): WishlistItemDto => ({
  targetPriceCents: null,
  addedPriceCents: 100000,
  addedAt: "2026-12-01T10:00:00Z",
  source: "search",
  ...overrides,
  product: product(id, overrides.product),
});

export const list = (...items: WishlistItemDto[]): WishlistDto => ({ items, max: 20 });
