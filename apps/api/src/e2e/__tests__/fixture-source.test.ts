import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { SHOP_ADAPTERS } from "../../scraping/shops/registry";
import { createFixtureSource, fixturePageMap, LINKED_PRODUCT_URL } from "../fixture-source";

const pages = fixturePageMap(SHOP_ADAPTERS);
const source = createFixtureSource(pages);

const HN_PHONES = SHOP_ADAPTERS.harveynorman.categories.mobiteli![0]!;
const LINKS_PHONES = SHOP_ADAPTERS.links.categories.mobiteli![0]!;
const EMMEZETA_TVS = SHOP_ADAPTERS.emmezeta.categories.televizori![0]!;

describe("fixturePageMap", () => {
  test("maps the first listing of phones and TVs to the saved first page", () => {
    expect(pages.get(HN_PHONES)).toMatch(/harveynorman[\\/]__fixtures__[\\/]mobiteli-p1\.html$/);
    expect(pages.get(LINKS_PHONES)).toMatch(/links[\\/]__fixtures__[\\/]mobiteli-p1\.html$/);
    expect(pages.get(EMMEZETA_TVS)).toMatch(/emmezeta[\\/]__fixtures__[\\/]televizori-p1\.html$/);
  });

  test("maps page 2 of a listing to the saved last page when there is one", () => {
    const linksPage2 = SHOP_ADAPTERS.links.pageUrl(LINKS_PHONES, 2);
    expect(pages.get(linksPage2)).toMatch(/links[\\/]__fixtures__[\\/]mobiteli-last\.html$/);
    // Links saved no last page of its TVs
    const linksTvs = SHOP_ADAPTERS.links.categories.televizori![0]!;
    expect(pages.has(SHOP_ADAPTERS.links.pageUrl(linksTvs, 2))).toBe(false);
  });

  test("maps the product page the link spec pastes, which no listing names", () => {
    expect(pages.get(LINKED_PRODUCT_URL)).toMatch(
      /emmezeta[\\/]__fixtures__[\\/]product-trust-gxt391-sale\.html$/,
    );
    for (const listing of pages.values()) {
      if (listing.includes("product-")) continue;
      expect(readFileSync(listing, "utf8")).not.toContain("666171");
    }
  });

  test("leaves out the categories decision 4 does not serve", () => {
    expect(pages.has(SHOP_ADAPTERS.harveynorman.categories.slusalice![0]!)).toBe(false);
  });
});

describe("createFixtureSource", () => {
  test("returns the saved page for a known URL", async () => {
    const outcome = await source.get(HN_PHONES);
    expect(outcome).toEqual({
      kind: "ok",
      status: 200,
      url: HN_PHONES,
      html: readFileSync(pages.get(HN_PHONES)!, "utf8"),
    });
  });

  test("answers every other URL with a 404 and never leaves the process", async () => {
    const outcome = await source.get("https://www.links.hr/hr/nepostojeca");
    expect(outcome).toMatchObject({ kind: "error", status: 404 });
  });

  test("serves pages the shop's own parser reads", async () => {
    for (const [slug, url] of [
      ["harveynorman", HN_PHONES],
      ["links", LINKS_PHONES],
      ["emmezeta", EMMEZETA_TVS],
    ] as const) {
      const outcome = await source.get(url);
      if (outcome.kind !== "ok") throw new Error(`${slug}: ${outcome.kind}`);
      expect(SHOP_ADAPTERS[slug].parseListing(outcome.html, url).items.length).toBeGreaterThan(0);
    }
  });

  test("serves the linked product page a little late, so its pending row can be seen", async () => {
    const started = Date.now();
    const outcome = await source.get(LINKED_PRODUCT_URL);
    if (outcome.kind !== "ok") throw new Error(outcome.kind);
    expect(Date.now() - started).toBeGreaterThanOrEqual(1_000);
    expect(
      SHOP_ADAPTERS.emmezeta.parseProductDetails(outcome.html, LINKED_PRODUCT_URL),
    ).toMatchObject({
      externalId: expect.any(String),
      title: expect.stringContaining("GXT391"),
    });
  });

  test("the saved last page ends the listing", async () => {
    const page2 = SHOP_ADAPTERS.emmezeta.pageUrl(EMMEZETA_TVS, 2);
    const outcome = await source.get(page2);
    if (outcome.kind !== "ok") throw new Error(outcome.kind);
    expect(SHOP_ADAPTERS.emmezeta.parseListing(outcome.html, page2).nextPageUrl).toBeNull();
  });

  test("rejects when the signal is already aborted, like the real sources", async () => {
    const controller = new AbortController();
    controller.abort(new Error("stopped"));
    await expect(source.get(HN_PHONES, controller.signal)).rejects.toThrow("stopped");
  });
});
