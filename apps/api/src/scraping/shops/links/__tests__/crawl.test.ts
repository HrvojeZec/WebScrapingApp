import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import type { FetchOutcome } from "../../../http/polite-fetch";
import type { PageSource } from "../../../page-source";
import type { BrowserHints } from "../../types";
import { crawlCategory } from "../../../../worker/crawl-category";
import { linksAdapter } from "../adapter";

const FIXTURES = path.resolve(__dirname, "../__fixtures__");
const FIRST = "https://www.links.hr/hr/mobiteli-010301";
const SECOND = `${FIRST}?pagenumber=2`;

function fixture(name: string): string {
  return readFileSync(path.join(FIXTURES, `${name}.html`), "utf8");
}

describe("Links crawl", () => {
  test("follows ?pagenumber= to the last page of a category over plain HTTP", async () => {
    // Page 2 answers with the last page's fixture, so the crawl ends there
    const pages: Record<string, string> = {
      [FIRST]: fixture("mobiteli-p1"),
      [SECOND]: fixture("mobiteli-last"),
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
    const adapter = { ...linksAdapter, categories: { mobiteli: [FIRST] } };

    const crawled = await crawlCategory(
      { source, maxPages: 30, signal: new AbortController().signal },
      adapter,
      "mobiteli",
    );

    expect(crawled).toMatchObject({ status: "ok", complete: true, pages: 2, error: null });
    expect(crawled.products).toHaveLength(64 + 19);
    expect(new Set(crawled.products.map((item) => item.externalId)).size).toBe(64 + 19);
    expect(calls).toEqual([
      { url: FIRST, hints: undefined },
      { url: SECOND, hints: undefined },
    ]);
  });
});
