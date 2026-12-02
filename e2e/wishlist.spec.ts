import { expect, test, type Page } from "@playwright/test";
import { signUpVerified, uniqueEmail } from "./support/account";
import { waitForResults } from "./support/results";

const SEARCH = "/pretraga?q=nordvik";
const HEART = /^Spremi na listu želja: /;

// A retry signs up again on the same backend: past the API's per-IP sign-in and email limits it
// would fail with 429 and leave the other account specs none either
test.describe.configure({ retries: 0 });

const wishlistWrite = (page: Page, method: "PUT" | "DELETE") =>
  page.waitForResponse(
    (response) =>
      response.url().includes("/api/wishlist/") && response.request().method() === method,
  );

test("a guest's heart leads to sign-in and back", async ({ page }) => {
  await page.goto(SEARCH);
  await waitForResults(page);

  await page.getByRole("main").getByRole("button", { name: HEART }).first().click();

  await expect(page).toHaveURL(`/prijava?next=${encodeURIComponent(SEARCH)}`);
  await expect(page.getByRole("heading", { name: "Prijava" })).toBeVisible();
});

test("an account saves a product, sets its target price and removes it", async ({ page }) => {
  await signUpVerified(page, uniqueEmail("wishlist"), "Lozinka-e2e-1");
  let title = "";

  await test.step("the heart on a card saves the product to the wishlist", async () => {
    await page.goto(SEARCH);
    await waitForResults(page);
    // The heart sits beside the card's text, so the first one is taken and named by its label
    const heart = page.getByRole("main").getByRole("button", { name: HEART }).first();
    title = (await heart.getAttribute("aria-label"))!.replace(HEART, "");
    await expect(heart).toHaveAttribute("aria-pressed", "false");

    const saved = wishlistWrite(page, "PUT");
    await heart.click();

    await expect(heart).toHaveAttribute("aria-pressed", "true");
    expect((await saved).ok()).toBe(true);
  });

  await test.step("the product is on the wishlist after a reload", async () => {
    await page.goto("/lista-zelja");
    await page.reload();

    await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
  });

  await test.step("a target price is saved and stays after a reload", async () => {
    const target = page.getByLabel("Ciljna cijena");
    const saved = wishlistWrite(page, "PUT");
    await target.fill("10");
    await target.press("Enter");
    expect((await saved).ok()).toBe(true);

    await page.reload();

    await expect(page.getByLabel("Ciljna cijena")).toHaveValue("10");
  });

  await test.step("removing the product takes it off the list", async () => {
    const removed = wishlistWrite(page, "DELETE");
    await page.getByRole("button", { name: `Makni s liste želja: ${title}` }).click();
    expect((await removed).ok()).toBe(true);

    await expect(page.getByRole("heading", { name: "Lista želja je prazna" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Lista želja je prazna" })).toBeVisible();
  });
});
