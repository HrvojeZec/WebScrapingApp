import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { productCards, waitForResults } from "./support/results";

const FIXTURE = path.resolve(
  __dirname,
  "../apps/api/src/scraping/shops/harveynorman/__fixtures__/mobiteli-p1.html",
);
const JOB_TIMEOUT_MS = 60_000;
const FRESH = /^Cijene su svježe/;
const FINISHED = /^(Cijene su osvježene|Dio trgovina nije osvježen|Osvježavanje nije uspjelo)/;

/** The first product title of the saved Harvey Norman page the fake worker serves. */
function firstFixtureTitle(): string {
  const html = readFileSync(FIXTURE, "utf8");
  const match = /class="product-item-link"[^>]*>([^<]+)</.exec(html);
  if (!match) throw new Error("No product link in the Harvey Norman fixture");
  return match[1]!.replace(/\s+/g, " ").trim();
}

test("“Osvježi cijene” runs the worker over saved shop pages", async ({ page }) => {
  const title = firstFixtureTitle();
  await page.goto("/pretraga?category=mobiteli");
  await waitForResults(page);

  const refresh = page.getByRole("button", { name: "Osvježi cijene" });
  const status = page.getByRole("status").filter({ hasText: /\S/ });
  await refresh.click();
  const message = status.getByText(/^(Cijene|Dio|Osvježa|U redu)/);
  await expect(message).toBeVisible();

  // A backend reused from an earlier local run within the cooldown already has fresh phones. CI
  // always starts a new one, so there a fresh answer means a retry hiding a failed first attempt
  if (FRESH.test(await message.innerText())) {
    expect(process.env.CI, "CI must see the refresh run, not a fresh answer").toBeFalsy();
    test.info().annotations.push({ type: "note", description: "reused backend: already fresh" });
  } else {
    await expect(status.getByText(FINISHED)).toBeVisible({ timeout: JOB_TIMEOUT_MS });
    await expect(status.getByRole("listitem")).toHaveCount(2);
    await expect(status.getByRole("listitem").filter({ hasText: "Harvey Norman" })).toBeVisible();
    await expect(status.getByRole("listitem").filter({ hasText: "Links" })).toContainText(
      /\d+ proizvod/,
    );
    // Emmezeta sells no phones, so it has no part in the job
    await expect(status).not.toContainText("Emmezeta");

    await refresh.click();
    await expect(status.getByText(FRESH)).toBeVisible();
  }

  await page.goto(`/pretraga?q=${encodeURIComponent("Galaxy A25")}`);
  await waitForResults(page);
  const card = productCards(page).filter({
    has: page.getByRole("link", { name: title, exact: true }),
  });
  await expect(card.first()).toBeVisible();
  expect(await card.first().innerText()).toMatch(/^Harvey Norman/);
});
