import { describe, expect, test } from "vitest";
import { emmezetaAdapter } from "../adapter";

const LIST = "https://www.emmezeta.hr/multimedija/televizori/led-lcd-i-oled-tv.html";

describe("emmezetaAdapter.pageUrl", () => {
  test("adds the page as ?p=N, which the shop renders (it ignores ?page=N)", () => {
    expect(emmezetaAdapter.pageUrl(LIST, 3)).toBe(`${LIST}?p=3`);
  });

  test("replaces a page number already in the URL", () => {
    expect(emmezetaAdapter.pageUrl(`${LIST}?p=2`, 5)).toBe(`${LIST}?p=5`);
  });
});
