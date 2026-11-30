import { z } from "zod";

/** Real shops, each with a scraper adapter. */
export const SHOP_SLUGS = ["harveynorman", "links", "emmezeta"] as const;
export type ShopSlug = (typeof SHOP_SLUGS)[number];
export const shopSlugSchema = z.enum(SHOP_SLUGS);

/** Made-up stores of the demo seed; no scraper ever runs for them. */
export const DEMO_STORE_SLUGS = ["demo-a", "demo-b", "demo-c"] as const;
export type DemoStoreSlug = (typeof DEMO_STORE_SLUGS)[number];

export const STORE_SLUGS = [...SHOP_SLUGS, ...DEMO_STORE_SLUGS] as const;
export type StoreSlug = (typeof STORE_SLUGS)[number];
export const storeSlugSchema = z.enum(STORE_SLUGS);

/** The shops StoreSeeker reads, for the API's store records and the data collection page. */
export const SHOPS: Record<ShopSlug, { name: string; baseUrl: string }> = {
  harveynorman: { name: "Harvey Norman", baseUrl: "https://www.harveynorman.hr" },
  links: { name: "Links", baseUrl: "https://www.links.hr" },
  emmezeta: { name: "Emmezeta", baseUrl: "https://www.emmezeta.hr" },
};

/** The token shops match in robots.txt groups. */
export const BOT_TOKEN = "StoreSeekerBot";
export const REPOSITORY_URL = "https://github.com/HrvojeZec/WebScrapingApp";
