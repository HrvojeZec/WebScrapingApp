import { z } from "zod";
import { LIMITS } from "./limits.js";
import { SHOP_SLUGS, SHOPS, type ShopSlug } from "./stores.js";

/**
 * Path of one product page per shop (spike 2.12.2026). Links ids have 9 or 10 digits, while its
 * categories end in 2, 4 or 6; Emmezeta categories have several segments. A Harvey Norman path
 * cannot tell a product from a top category (`/mobiteli`), so its parser decides.
 */
export const PRODUCT_URL_PATTERNS: Record<ShopSlug, RegExp> = {
  harveynorman: /^\/[a-z0-9]+(?:-[a-z0-9]+)*$/,
  links: /^\/hr\/[a-z0-9]+(?:-[a-z0-9]+)*-\d{9,10}$/,
  emmezeta: /^\/[a-z0-9]+(?:-[a-z0-9]+)*-\d+\.html$/,
};

// Bare host, www. and m. all name the same shop; the canonical URL uses the shop's baseUrl
const SHOP_BY_HOST = new Map<string, ShopSlug>(
  SHOP_SLUGS.flatMap((slug) => {
    const domain = new URL(SHOPS[slug].baseUrl).hostname.replace(/^www\./, "");
    return [domain, `www.${domain}`, `m.${domain}`].map((host) => [host, slug] as const);
  }),
);

function parseLink(raw: string): URL | null {
  const text = raw.trim();
  // A link copied from the address bar may lack its scheme
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    return new URL(withScheme);
  } catch {
    return null;
  }
}

function productLink(raw: string): { shop: ShopSlug; url: string } | null {
  const url = parseLink(raw);
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
  if (url.username || url.password || url.port) return null;

  const shop = SHOP_BY_HOST.get(url.hostname);
  if (!shop) return null;

  // Slugs are lower case on every shop, and a trailing slash serves the same page
  const path = url.pathname.replace(/\/+$/, "").toLowerCase();
  if (!PRODUCT_URL_PATTERNS[shop].test(path)) return null;
  return { shop, url: `${SHOPS[shop].baseUrl}${path}` };
}

/**
 * The one URL of a product page, so a link with tracking parameters, a hash, a trailing slash,
 * http or another host form reaches the same product. Null for other sites and non-product paths.
 */
export function canonicalProductUrl(raw: string): string | null {
  return productLink(raw)?.url ?? null;
}

export function shopOfProductUrl(raw: string): ShopSlug | null {
  return productLink(raw)?.shop ?? null;
}

export const PRODUCT_LINK_MESSAGE =
  "Zalijepi poveznicu proizvoda iz Linksa, Harvey Normana ili Emmezete.";

export const productLinkSchema = z
  .string()
  .trim()
  .max(LIMITS.linkUrlMax)
  .refine((raw) => canonicalProductUrl(raw) !== null, { message: PRODUCT_LINK_MESSAGE });
