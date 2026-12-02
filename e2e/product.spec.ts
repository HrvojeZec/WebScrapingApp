import { expect, test, type APIRequestContext } from "@playwright/test";
import { productCards, waitForResults } from "./support/results";

type Product = { id: string; title: string };

// The demo seed sells some models in more than one demo store; this finds one through the API
async function productSoldInSeveralStores(request: APIRequestContext): Promise<Product> {
  const page = await request.get("/api/products?q=nordvik");
  const { items } = (await page.json()) as { items: Product[] };
  for (const item of items) {
    const detail = await request.get(`/api/products/${item.id}`);
    const { sameProducts } = (await detail.json()) as { sameProducts: Product[] };
    if (sameProducts.length > 0) return item;
  }
  throw new Error("The demo seed has no product in several stores");
}

test("a card opens the product page with its history, lowest price and other stores", async ({
  page,
  request,
}) => {
  const product = await productSoldInSeveralStores(request);
  await page.goto(`/pretraga?q=${encodeURIComponent(product.title)}`);
  await waitForResults(page);

  await productCards(page).getByRole("link", { name: product.title, exact: true }).first().click();

  await expect(page).toHaveURL(/\/proizvod\/[0-9a-f]{24}$/);
  await expect(page.getByRole("heading", { level: 1, name: product.title })).toBeVisible();
  const history = page.getByRole("region", { name: "Povijest cijene" });
  await expect(history.getByRole("application")).toBeVisible();
  await expect(page.getByText(/^Najniža u 30 dana: /)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Isti proizvod u drugim trgovinama" }),
  ).toBeVisible();
});

test("an unknown product shows the not-found page", async ({ page }) => {
  await page.goto("/proizvod/000000000000000000000000");
  await expect(
    page.getByRole("heading", { name: "Ovaj proizvod ne postoji ili je uklonjen" }),
  ).toBeVisible();
});
