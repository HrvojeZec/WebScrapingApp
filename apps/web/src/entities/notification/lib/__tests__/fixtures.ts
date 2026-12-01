import type { NotificationDto, NotificationsDto, ProductDto } from "@storeseeker/shared";

const product = (id: string, overrides: Partial<ProductDto> = {}): ProductDto => ({
  id,
  storeSlug: "demo-a",
  storeName: "Demo trgovina A",
  title: "Televizor",
  url: `https://example.com/${id}`,
  imageUrl: null,
  priceCents: 89900,
  regularPriceCents: null,
  discountPercent: 0,
  currency: "EUR",
  available: true,
  categories: ["televizori"],
  lastSeenAt: "2026-12-01T10:00:00Z",
  ...overrides,
});

export const notification = (
  id: string,
  overrides: Partial<Omit<NotificationDto, "product">> & { product?: Partial<ProductDto> } = {},
): NotificationDto => ({
  id,
  priceCents: 89900,
  previousPriceCents: 100000,
  targetPriceCents: null,
  read: false,
  createdAt: "2026-12-01T07:10:00Z",
  ...overrides,
  product: product(`p-${id}`, overrides.product),
});

/** The list with `unreadCount` as the API counts it, from these items. */
export const notifications = (...items: NotificationDto[]): NotificationsDto => ({
  items,
  unreadCount: items.filter((item) => !item.read).length,
});
