import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { SHARED_ACCOUNT_STATE } from "./support/account";
import { productCards, waitForResults } from "./support/results";

const FIXTURE = path.resolve(
  __dirname,
  "../apps/api/src/scraping/shops/links/__fixtures__/konzole-p1.html",
);
// Names the console category only, so the empty result offers that one
const TERM = "playstation portal";
const SEARCH = `/pretraga?q=${encodeURIComponent(TERM)}`;
const TRACK = "Dodaj u praćenje: Igraće konzole";
const JOB_TIMEOUT_MS = 60_000;

/** The PlayStation Portal's title on the saved Links page the fake worker serves. */
function fixtureTitle(): string {
  const match = /title="(Igraća konzola SONY Playstation Portal[^"]*)"/.exec(
    readFileSync(FIXTURE, "utf8"),
  );
  if (!match) throw new Error("No PlayStation Portal in the Links console fixture");
  return match[1]!;
}

// Tracking is global and cannot be undone from the web: a retry would find the category tracked
test.describe.configure({ retries: 0 });

test("a guest's “Dodaj u praćenje” leads to sign-in and back", async ({ page }) => {
  await page.goto(SEARCH);
  await expect(page.getByRole("heading", { name: "Nema proizvoda" })).toBeVisible();
  await expect(page.getByText("Kategoriju „Igraće konzole“ još ne pratimo.")).toBeVisible();

  await page.getByRole("button", { name: TRACK }).click();

  await expect(page).toHaveURL(`/prijava?next=${encodeURIComponent(SEARCH)}`);
  await expect(page.getByRole("heading", { name: "Prijava" })).toBeVisible();
});

test.describe("signed in", () => {
  test.use({ storageState: SHARED_ACCOUNT_STATE });

  test("an account adds a category and its products appear", async ({ page }) => {
    const title = fixtureTitle();
    await page.goto(SEARCH);
    await expect(page.getByRole("heading", { name: "Nema proizvoda" })).toBeVisible();

    await page.getByRole("button", { name: TRACK }).click();

    // Links has the saved page, Harvey Norman none, so the first crawl is partial; when it ends
    // the search reloads and the empty result with the button gives way to the products
    const card = productCards(page).filter({
      has: page.getByRole("link", { name: title, exact: true }),
    });
    await expect(card.first()).toBeVisible({ timeout: JOB_TIMEOUT_MS });
    await waitForResults(page);
    expect(await card.first().innerText()).toMatch(/^Links/);

    await test.step("the category is tracked everywhere", async () => {
      await page.goto("/");
      const catalog = page.getByRole("region", { name: "Što pratimo" });
      await expect(catalog.getByRole("link", { name: /^Igraće konzole/ })).toBeVisible();

      await page.goto("/pretraga?category=konzole");
      await waitForResults(page);
      await expect(page.getByRole("checkbox", { name: /^Igraće konzole/ })).toBeChecked();
    });
  });
});
