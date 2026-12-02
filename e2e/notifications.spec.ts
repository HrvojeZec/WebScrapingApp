import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { signUpVerified, uniqueEmail } from "./support/account";
import { dropPrice } from "./support/control";

type Product = { id: string; title: string; priceCents: number };

// A retry signs up again on the same backend: past the API's per-IP sign-in and email limits it
// would fail with 429 and leave the other account specs none either
test.describe.configure({ retries: 0 });

const euros = new Intl.NumberFormat("hr-HR", { style: "currency", currency: "EUR" });
const formatPrice = (cents: number) => euros.format(cents / 100);
const tenPercentOff = (cents: number) => Math.round(cents * 0.9);

async function twoProducts(request: APIRequestContext): Promise<[Product, Product]> {
  const response = await request.get("/api/products?q=nordvik");
  const { items } = (await response.json()) as { items: Product[] };
  const [first, second] = items;
  if (!first || !second) throw new Error("The demo seed has fewer than two nordvik products");
  return [first, second];
}

async function saveToWishlist(page: Page, product: Product) {
  await page.goto(`/proizvod/${product.id}`);
  const heart = page.getByRole("button", { name: `Spremi na listu želja: ${product.title}` });
  const saved = page.waitForResponse(
    (response) =>
      response.url().includes(`/api/wishlist/${product.id}`) &&
      response.request().method() === "PUT",
  );
  await heart.click();
  expect((await saved).ok()).toBe(true);
}

const bell = (page: Page) => page.getByRole("button", { name: /^Obavijesti/ });

test("a price drop on the wishlist rings the bell until it is read", async ({ page, request }) => {
  const [first, second] = await twoProducts(request);
  await signUpVerified(page, uniqueEmail("notifications"), "Lozinka-e2e-1");
  await saveToWishlist(page, first);
  await expect(bell(page)).toHaveAccessibleName("Obavijesti");

  await test.step("a drop of 10 % shows the badge 1 after a reload", async () => {
    await dropPrice(first.id, tenPercentOff(first.priceCents));
    await page.reload();

    await expect(bell(page)).toHaveAccessibleName("Obavijesti, 1 nepročitana");
    await expect(bell(page)).toHaveText("1");
  });

  await test.step("the open bell shows the new price, and its link opens the product", async () => {
    await bell(page).click();
    const row = page
      .getByRole("dialog", { name: "Obavijesti" })
      .getByRole("link")
      .filter({ hasText: first.title });
    await expect(row).toContainText(
      `${formatPrice(first.priceCents)} → ${formatPrice(tenPercentOff(first.priceCents))}`,
    );

    await row.click();

    await expect(page).toHaveURL(`/proizvod/${first.id}`);
    await expect(bell(page)).toHaveAccessibleName("Obavijesti");
    await expect(bell(page)).toHaveText("");
  });

  await test.step("'Označi sve kao pročitano' clears two unread notifications", async () => {
    await saveToWishlist(page, second);
    await dropPrice(first.id, Math.round(first.priceCents * 0.8));
    await dropPrice(second.id, tenPercentOff(second.priceCents));
    await page.reload();
    await expect(bell(page)).toHaveAccessibleName("Obavijesti, 2 nepročitane");

    await bell(page).click();
    await page.getByRole("button", { name: "Označi sve kao pročitano" }).click();

    await expect(bell(page)).toHaveAccessibleName("Obavijesti");
    await page.reload();
    await expect(bell(page)).toHaveAccessibleName("Obavijesti");
    await expect(bell(page)).toHaveText("");
  });
});
