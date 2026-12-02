import { describe, expect, test } from "vitest";
import { LIMITS, canonicalProductUrl, productLinkSchema, shopOfProductUrl } from "../index.js";

const LINKS =
  "https://www.links.hr/hr/mobitel-samsung-galaxy-a27-5g-67-6gb-128gb-android-16-rozi-0103011711";
const HN = "https://www.harveynorman.hr/mobitel-samsung-galaxy-a25-6gb-128gb-crni";
const EMMEZETA = "https://www.emmezeta.hr/trust-gxt391-thian-bezicne-gaming-slusalice-666171.html";

describe("canonicalProductUrl", () => {
  test("canonical URL drops query, hash and trailing slash", () => {
    expect(canonicalProductUrl(`${LINKS}?utm_source=newsletter&utm_medium=email#reviews`)).toBe(
      LINKS,
    );
    expect(canonicalProductUrl(`${LINKS}/`)).toBe(LINKS);
    expect(canonicalProductUrl(`${HN}/?gclid=abc`)).toBe(HN);
    expect(canonicalProductUrl(`${EMMEZETA}#opis`)).toBe(EMMEZETA);
    expect(canonicalProductUrl(`  ${EMMEZETA}?p=1  `)).toBe(EMMEZETA);
  });

  test("http and m. hosts map to the shop's base URL", () => {
    expect(canonicalProductUrl(LINKS.replace("https://www.", "http://"))).toBe(LINKS);
    expect(canonicalProductUrl(LINKS.replace("https://www.", "https://m."))).toBe(LINKS);
    expect(canonicalProductUrl(HN.replace("https://www.", "http://www."))).toBe(HN);
    expect(canonicalProductUrl(HN.replace("https://www.", "https://"))).toBe(HN);
    expect(canonicalProductUrl(EMMEZETA.replace("https://www.", "HTTPS://WWW."))).toBe(EMMEZETA);
    // Pasted without a scheme
    expect(canonicalProductUrl(EMMEZETA.replace("https://", ""))).toBe(EMMEZETA);
  });

  test("other hosts and non-product paths are null", () => {
    for (const raw of [
      "",
      "not a link",
      "https://www.bigbang.hr/mobitel-samsung-galaxy-a25-6gb-128gb-crni",
      "https://links.hr.example.com/hr/mobitel-0103011711",
      "https://evil.example/?u=https://www.links.hr/hr/mobitel-0103011711",
      "ftp://www.links.hr/hr/mobitel-samsung-0103011711",
      "https://user:pass@www.links.hr/hr/mobitel-samsung-0103011711",
      "https://www.links.hr:8443/hr/mobitel-samsung-0103011711",
      // Links categories end in 2, 4 or 6 digits
      "https://www.links.hr/hr/mobiteli-010301",
      "https://www.links.hr/hr/",
      "https://www.harveynorman.hr/",
      "https://www.harveynorman.hr/informatika/monitori",
      "https://www.harveynorman.hr/catalog/product/view/id/1",
      "https://www.harveynorman.hr/catalogsearch/result?q=x",
      "https://www.emmezeta.hr/multimedija/informatika/racunalni-monitori.html",
      "https://www.emmezeta.hr/televizori",
    ]) {
      expect(canonicalProductUrl(raw), raw).toBeNull();
    }
  });
});

describe("shopOfProductUrl", () => {
  test("names the shop of a product link, null otherwise", () => {
    expect(shopOfProductUrl(`${LINKS}?x=1`)).toBe("links");
    expect(shopOfProductUrl(HN)).toBe("harveynorman");
    expect(shopOfProductUrl(EMMEZETA)).toBe("emmezeta");
    expect(shopOfProductUrl("https://www.links.hr/hr/mobiteli-010301")).toBeNull();
  });
});

describe("productLinkSchema", () => {
  test("schema message names the three shops", () => {
    const result = productLinkSchema.safeParse("https://example.com/proizvod");

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "Zalijepi poveznicu proizvoda iz Linksa, Harvey Normana ili Emmezete.",
    );
  });

  test("accepts a product link, trimmed", () => {
    expect(productLinkSchema.parse(`  ${LINKS}  `)).toBe(LINKS);
  });

  test("a link longer than linkUrlMax is refused", () => {
    const long = `${LINKS}?q=${"a".repeat(LIMITS.linkUrlMax)}`;

    expect(productLinkSchema.safeParse(long).success).toBe(false);
  });
});
