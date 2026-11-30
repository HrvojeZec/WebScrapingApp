import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import type { FetchOutcome } from "../../../http/polite-fetch";
import type { PageSource } from "../../../page-source";
import type { BrowserHints } from "../../types";
import { crawlCategory } from "../../../../worker/crawl-category";
import { emmezetaAdapter } from "../adapter";

const FIXTURES = path.resolve(__dirname, "../__fixtures__");
const FIRST = "https://www.emmezeta.hr/multimedija/televizori/led-lcd-i-oled-tv.html";
const SECOND = `${FIRST}?p=2`;

function fixture(name: string): string {
  return readFileSync(path.join(FIXTURES, `${name}.html`), "utf8");
}

describe("Emmezeta crawl", () => {
  test("follows ?p= to the last page of a category in the browser", async () => {
    // Page 2 answers with the last page's fixture, so the crawl ends there
    const pages: Record<string, string> = {
      [FIRST]: fixture("televizori-p1"),
      [SECOND]: fixture("televizori-last"),
    };
    const calls: { url: string; hints: BrowserHints | undefined }[] = [];
    const source: PageSource = {
      get(url, _signal, hints): Promise<FetchOutcome> {
        calls.push({ url, hints });
        const html = pages[url];
        return Promise.resolve(
          html === undefined
            ? { kind: "error", message: `unexpected ${url}` }
            : { kind: "ok", status: 200, url, html },
        );
      },
    };
    const adapter = { ...emmezetaAdapter, categories: { televizori: [FIRST] } };

    const crawled = await crawlCategory(
      { source, maxPages: 30, signal: new AbortController().signal },
      adapter,
      "televizori",
    );

    expect(crawled).toMatchObject({ status: "ok", complete: true, pages: 2, error: null });
    expect(crawled.products).toHaveLength(36 + 6);
    expect(new Set(crawled.products.map((item) => item.externalId)).size).toBe(36 + 6);
    const hints = emmezetaAdapter.fetchMethod === "browser" ? emmezetaAdapter.browser : undefined;
    expect(hints).toEqual({ waitForSelector: ".products .product-item .base-currency-price" });
    expect(calls).toEqual([
      { url: FIRST, hints },
      { url: SECOND, hints },
    ]);
  });
});
