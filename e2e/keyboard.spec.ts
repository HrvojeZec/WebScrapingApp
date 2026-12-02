import { expect, test, type Page } from "@playwright/test";
import { SHARED_ACCOUNT_STATE } from "./support/account";
import { waitForResults } from "./support/results";

// Far more stops than the search page has; reaching the footer before this proves there is no trap
const MAX_TABS = 300;
const FOOTER_LAST_LINK = "Izvorni kod na GitHubu";
// A card's link sits a few levels inside the card that draws its ring
const FOCUS_ANCESTOR_DEPTH = 4;

/** `kind` is the tag, with the type of an input ("input:checkbox"). */
type Stop = { name: string; kind: string; visibleFocus: boolean };

/**
 * What has focus now, and whether it shows (Review Focus 3): an outline or a ring on it, or an
 * outline on a close ancestor, as a product card draws around its title link.
 */
function focusedStop(page: Page): Promise<Stop | null> {
  return page.evaluate((ancestorDepth) => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return null;
    const style = getComputedStyle(element);
    const outlined = (node: Element) => {
      const own = getComputedStyle(node);
      return own.outlineStyle !== "none" && parseFloat(own.outlineWidth) > 0;
    };
    let outline = false;
    let node: Element | null = element;
    for (let level = 0; node && level <= ancestorDepth && !outline; level += 1) {
      outline = outlined(node);
      node = node.parentElement;
    }
    const ring = style.boxShadow !== "none";
    return {
      name: (
        element.getAttribute("aria-label") ??
        (element as HTMLInputElement).labels?.[0]?.textContent ??
        element.textContent ??
        ""
      )
        .trim()
        .slice(0, 60),
      kind:
        element instanceof HTMLInputElement
          ? `input:${element.type}`
          : element.tagName.toLowerCase(),
      visibleFocus: outline || ring,
    };
  }, FOCUS_ANCESTOR_DEPTH);
}

/** Tabs until `done` says so; fails past MAX_TABS (a focus trap). */
async function tabUntil(page: Page, done: (stop: Stop) => boolean): Promise<Stop[]> {
  const stops: Stop[] = [];
  for (let tab = 0; tab < MAX_TABS; tab += 1) {
    await page.keyboard.press("Tab");
    const stop = await focusedStop(page);
    if (!stop) continue;
    stops.push(stop);
    if (done(stop)) return stops;
  }
  throw new Error(`No end after ${MAX_TABS} tabs: ${stops.map((stop) => stop.name).join(" | ")}`);
}

test("the skip link is the first stop and moves focus to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skip = page.getByRole("link", { name: "Preskoči na sadržaj" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("main")).toBeFocused();
});

test("Tab reaches the search, the filters and the cards, with a visible focus", async ({
  page,
}) => {
  await page.goto("/pretraga?q=nordvik");
  await waitForResults(page);

  const stops = await tabUntil(page, (stop) => stop.name === FOOTER_LAST_LINK);

  expect(
    stops.some((stop) => stop.name.startsWith("Pretraži proizvode")),
    "search",
  ).toBe(true);
  expect(
    stops.some((stop) => stop.kind === "input:checkbox"),
    "filters",
  ).toBe(true);
  expect(
    stops.some((stop) => stop.kind === "a" && /nordvik/i.test(stop.name)),
    "cards",
  ).toBe(true);
  expect(
    stops.filter((stop) => !stop.visibleFocus).map((stop) => `${stop.kind} "${stop.name}"`),
    "stops without a visible focus",
  ).toEqual([]);
});

test.describe("signed in", () => {
  test.use({ storageState: SHARED_ACCOUNT_STATE });

  test("the bell opens with Enter, reaches its notification and Escape gives focus back", async ({
    page,
  }) => {
    await page.goto("/");
    const bell = page.getByRole("banner").getByRole("button", { name: /^Obavijesti/ });
    await expect(bell).toBeVisible();

    await tabUntil(page, (stop) => stop.name.startsWith("Obavijesti"));
    await expect(bell).toBeFocused();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "Obavijesti" });
    await expect(dialog).toBeVisible();
    const notification = dialog.getByRole("link").first();
    // The trap keeps Tab inside the list: "Označi sve kao pročitano", then the notification
    await tabUntil(page, (stop) => stop.kind === "a");
    await expect(notification).toBeFocused();

    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    await expect(bell).toBeFocused();
  });

  test("the account pages show a visible focus on every stop", async ({ page }) => {
    for (const path of ["/lista-zelja", "/racun"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      const stops = await tabUntil(page, (stop) => stop.name === FOOTER_LAST_LINK);

      expect(
        stops.filter((stop) => !stop.visibleFocus).map((stop) => `${stop.kind} "${stop.name}"`),
        `stops without a visible focus on ${path}`,
      ).toEqual([]);
    }
  });
});
