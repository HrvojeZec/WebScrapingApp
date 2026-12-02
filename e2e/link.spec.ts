import { expect, test, type Page } from "@playwright/test";
import { SHARED_ACCOUNT_STATE } from "./support/account";

// The product page the E2E backend serves for this link (LINKED_PRODUCT_URL in fixture-source.ts);
// no saved listing names it, so the worker adds it as a new product
const PRODUCT_URL =
  "https://www.emmezeta.hr/trust-gxt391-thian-bezicne-gaming-slusalice-666171.html";
const TITLE = "Trust GXT391 THIAN bežične gaming slušalice";
const LINKS_TAB = "/lista-zelja?tab=poveznice";
const SHOP_SENTENCE = "Zalijepi poveznicu proizvoda iz Linksa, Harvey Normana ili Emmezete.";
const JOB_TIMEOUT_MS = 30_000;

// The link lands on the shared account's list for good: a retry would find it there already
test.describe.configure({ retries: 0 });

const linkPosts = (page: Page) => {
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/wishlist/links")) {
      posts.push(request.url());
    }
  });
  return posts;
};

test("the empty search result leads a guest to sign-in and on to the links tab", async ({
  page,
}) => {
  await page.goto("/pretraga?q=smartwatch");
  await expect(page.getByRole("heading", { name: "Nema proizvoda" })).toBeVisible();

  await page.getByRole("link", { name: "Dodaj je na listu želja, pod Po poveznici." }).click();

  await expect(page).toHaveURL(`/prijava?next=${encodeURIComponent(LINKS_TAB)}`);
});

test.describe("signed in", () => {
  test.use({ storageState: SHARED_ACCOUNT_STATE });

  test("a pasted product link becomes a wishlist item with a target price", async ({ page }) => {
    const posts = linkPosts(page);
    await page.goto(LINKS_TAB);
    await expect(page.getByRole("tab", { name: /^Po poveznici/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const field = page.getByLabel("Poveznica proizvoda");
    const track = page.getByRole("button", { name: "Prati" });

    await test.step("another site's link gets the shop sentence and no request", async () => {
      await field.fill("https://www.example.com/proizvod/1");
      await expect(page.getByText(SHOP_SENTENCE)).toBeVisible();
      await track.click();
      await expect(field).toBeFocused();
      expect(posts).toHaveLength(0);
    });

    await test.step("the product link waits in a pending row, the field is ready again", async () => {
      await field.fill(`${PRODUCT_URL}?utm_source=e2e#opis`);
      await expect(page.getByText(SHOP_SENTENCE)).toBeHidden();
      await track.click();

      const pending = page.getByRole("list", { name: "Poveznice na čekanju" });
      // The API keeps the canonical link, without the tracking parameters
      await expect(pending.getByTitle(PRODUCT_URL, { exact: true })).toBeVisible();
      await expect(pending.getByText(/^(U redu, \d+\.|Dohvaćam proizvod…)$/)).toBeVisible();
      await expect(field).toHaveValue("");
      await expect(field).toBeFocused();
      expect(posts).toHaveLength(1);
    });

    await test.step("the worker reads the page and the product takes the row's place", async () => {
      const heading = page.getByRole("heading", { level: 2, name: TITLE });
      await expect(heading).toBeVisible({ timeout: JOB_TIMEOUT_MS });
      await expect(page.getByRole("list", { name: "Poveznice na čekanju" })).toBeHidden();
      await expect(page.getByRole("tab", { name: "Po poveznici (1)" })).toBeVisible();
      const row = page.getByRole("article").filter({ has: heading });
      await expect(row).toContainText("54,99");
    });

    await test.step("its target price is saved and stays after a reload", async () => {
      const row = page
        .getByRole("article")
        .filter({ has: page.getByRole("heading", { level: 2, name: TITLE }) });
      const saved = page.waitForResponse(
        (response) =>
          response.url().includes("/api/wishlist/") && response.request().method() === "PUT",
      );
      await row.getByLabel("Ciljna cijena").fill("45");
      await row.getByLabel("Ciljna cijena").press("Enter");
      expect((await saved).ok()).toBe(true);

      await page.reload();

      await expect(
        page
          .getByRole("article")
          .filter({ has: page.getByRole("heading", { level: 2, name: TITLE }) })
          .getByLabel("Ciljna cijena"),
      ).toHaveValue("45");
    });

    await test.step("it is not on the saved tab", async () => {
      await page.getByRole("tab", { name: /^Spremljeno/ }).click();
      await expect(page).toHaveURL("/lista-zelja");
      await expect(page.getByRole("heading", { level: 2, name: TITLE })).toBeHidden();
    });
  });
});
