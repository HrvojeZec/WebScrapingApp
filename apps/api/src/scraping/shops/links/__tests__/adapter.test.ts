import { describe, expect, test } from "vitest";
import { linksAdapter } from "../adapter";

describe("linksAdapter.pageUrl", () => {
  test("adds the page as ?pagenumber=N, which robots.txt allows (/category/products is not)", () => {
    expect(linksAdapter.pageUrl("https://www.links.hr/hr/laptopi-010101", 3)).toBe(
      "https://www.links.hr/hr/laptopi-010101?pagenumber=3",
    );
  });
});
