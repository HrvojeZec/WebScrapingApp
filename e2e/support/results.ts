import { expect, type Locator, type Page } from "@playwright/test";

/** The grid's product cards: each one is the block around its h2 with the product link. */
export function productCards(page: Page): Locator {
  return page
    .getByRole("heading", { level: 2 })
    .filter({ has: page.getByRole("link") })
    .locator("xpath=..");
}

/** Waits until the grid shows the answer to the current URL, not an older page or placeholders. */
export async function waitForResults(page: Page): Promise<void> {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
}

/** "Cijena: 1.299,99 €" → 129999 */
export function priceCentsOf(cardText: string): number {
  const match = /Cijena(?: na sniženju)?:\s*([\d.]+),(\d{2})/.exec(cardText);
  if (!match) throw new Error(`No price in "${cardText}"`);
  return Number(match[1]!.replaceAll(".", "")) * 100 + Number(match[2]);
}
