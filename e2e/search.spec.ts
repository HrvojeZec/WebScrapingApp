import { expect, test } from "@playwright/test";
import { priceCentsOf, productCards, waitForResults } from "./support/results";

// A made-up brand of the demo seed, sold in every demo store
const TERM = "nordvik";

test.beforeEach(async ({ page }) => {
  await page.goto(`/pretraga?q=${TERM}`);
  await waitForResults(page);
});

test("a search from the home page leads to the results with their count", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("combobox", { name: "Pretraži proizvode" }).fill(TERM);
  await page.getByRole("main").getByRole("button", { name: "Pretraži", exact: true }).click();

  await expect(page).toHaveURL(new RegExp(`/pretraga\\?q=${TERM}$`));
  await expect(page.getByRole("heading", { level: 1 })).toContainText(TERM, { ignoreCase: true });
  await expect(page.getByText(/^\d+ proizvod/)).toBeVisible();
  await waitForResults(page);
  await expect(productCards(page).first()).toBeVisible();
});

test("the store filter keeps only that store's cards and survives a reload", async ({ page }) => {
  // The filters are controlled by the URL, so the box is checked only after the navigation
  const storeA = page.getByRole("checkbox", { name: /^Demo trgovina A/ });
  await storeA.click();
  await expect(storeA).toBeChecked();
  await expect(page).toHaveURL(/store=demo-a/);
  await waitForResults(page);

  const stores = await productCards(page).allInnerTexts();
  expect(stores.length).toBeGreaterThan(0);
  for (const card of stores) expect(card.startsWith("Demo trgovina A")).toBe(true);

  await page.reload();
  await waitForResults(page);
  await expect(page).toHaveURL(/store=demo-a/);
  await expect(storeA).toBeChecked();
});

test("“Samo sniženo” keeps only cards on sale", async ({ page }) => {
  const discounted = page.getByRole("switch", { name: "Samo sniženo" });
  await discounted.click();
  await expect(discounted).toBeChecked();
  await expect(page).toHaveURL(/discounted=true/);
  await waitForResults(page);

  const cards = await productCards(page).allInnerTexts();
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) expect(card).toContain("Cijena na sniženju");
});

test("sorting by the lowest price gives a page of rising prices", async ({ page }) => {
  await page.getByRole("combobox", { name: "Sortiraj" }).click();
  await page.getByRole("option", { name: "Najniža cijena" }).click();
  await expect(page).toHaveURL(/sort=price_asc/);
  await waitForResults(page);

  const prices = (await productCards(page).allInnerTexts()).map(priceCentsOf);
  expect(prices.length).toBeGreaterThan(1);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});

test("a search with no match shows the empty state", async ({ page }) => {
  await page.goto("/pretraga?q=qwzxqwzx");
  await expect(page.getByRole("heading", { name: "Nema proizvoda" })).toBeVisible();
  await expect(productCards(page)).toHaveCount(0);
});
