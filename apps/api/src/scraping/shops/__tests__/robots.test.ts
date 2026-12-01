// robots.txt fixtures fetched on 30.11.2026 with botUserAgent(), one request per shop
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { SHOP_SLUGS, type ShopSlug } from "@storeseeker/shared";
import { robotsFromResponse } from "../../http/robots";
import { SHOP_ADAPTERS } from "../registry";

// A search page each shop's robots.txt forbids, which proves the fixture is the real file.
// Emmezeta's robots.txt is only "Allow: /", so for it the adapter's own rule keeps search pages
// out (registry.test.ts)
const FORBIDDEN_SEARCH: Record<ShopSlug, string | null> = {
  harveynorman: "/catalogsearch/result/?q=tv",
  links: "/hr/search?q=tv",
  emmezeta: null,
};

function rulesOf(slug: ShopSlug) {
  const body = readFileSync(path.join(__dirname, "..", slug, "__fixtures__", "robots.txt"), "utf8");
  return robotsFromResponse(SHOP_ADAPTERS[slug].origin, { status: 200, body }).rules;
}

describe("robots.txt of each shop", () => {
  test.each(SHOP_SLUGS)("%s allows every listing and its next pages", (slug) => {
    const adapter = SHOP_ADAPTERS[slug];
    const rules = rulesOf(slug);
    for (const url of Object.values(adapter.categories).flat()) {
      expect(rules.isAllowed(url), url).toBe(true);
      expect(rules.isAllowed(adapter.pageUrl(url, 2)), adapter.pageUrl(url, 2)).toBe(true);
    }
  });

  test.each(SHOP_SLUGS.filter((slug) => FORBIDDEN_SEARCH[slug] !== null))(
    "%s forbids its search page",
    (slug) => {
      const url = new URL(FORBIDDEN_SEARCH[slug] ?? "", SHOP_ADAPTERS[slug].origin).href;
      expect(rulesOf(slug).isAllowed(url)).toBe(false);
    },
  );

  // One product of each shop's listing fixture, which is where the wishlist's URLs come from
  test.each([
    ["harveynorman", "https://www.harveynorman.hr/mobitel-samsung-galaxy-a25-6gb-128gb-crni"],
    [
      "links",
      "https://www.links.hr/hr/mobitel-honor-90-5g-67-8gb-256gb-android-13-zeleni-010301527",
    ],
    [
      "emmezeta",
      "https://www.emmezeta.hr/tcl-75c6k-75-189cm-4k-uhd-qd-mini-led-144hz-google-tv-smart-tv-696831.html",
    ],
  ] as const)("%s allows its product pages", (slug, url) => {
    expect(rulesOf(slug).isAllowed(url)).toBe(true);
  });

  test("harveynorman forbids the old /catalog/product/view/ product URLs", () => {
    expect(
      rulesOf("harveynorman").isAllowed("https://www.harveynorman.hr/catalog/product/view/id/1"),
    ).toBe(false);
  });

  test("emmezeta allows everything", () => {
    expect(
      rulesOf("emmezeta").isAllowed("https://www.emmezeta.hr/catalogsearch/result/?q=tv"),
    ).toBe(true);
  });
});
