import type { ProductDto, WishlistDto, WishlistItemDto } from "@storeseeker/shared";

/** The list with this item in place of the product's old one, or first if it is new. */
export function withItem(list: WishlistDto, item: WishlistItemDto): WishlistDto {
  const id = item.product.id;
  const items = list.items.some((entry) => entry.product.id === id)
    ? list.items.map((entry) => (entry.product.id === id ? item : entry))
    : [item, ...list.items];
  return { ...list, items };
}

/** The list without the product. */
export function withoutItem(list: WishlistDto, productId: string): WishlistDto {
  return { ...list, items: list.items.filter((entry) => entry.product.id !== productId) };
}

/** The item the API will make of a newly added product: its price now and no target price. */
export function newItem(product: ProductDto, now: Date): WishlistItemDto {
  return {
    product,
    targetPriceCents: null,
    addedPriceCents: product.priceCents,
    addedAt: now.toISOString(),
    source: "search",
  };
}

/** The list with this item in place of the product's old one; a product no longer on it stays off. */
export function replaceItem(list: WishlistDto, item: WishlistItemDto): WishlistDto {
  const id = item.product.id;
  if (!list.items.some((entry) => entry.product.id === id)) return list;
  return { ...list, items: list.items.map((entry) => (entry.product.id === id ? item : entry)) };
}
