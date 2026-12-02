import { expect, type Browser, type Page } from "@playwright/test";
import { dropPrice, latestEmail } from "./control";
import { WEB_URL } from "./urls";

/** Unique per test run, so reruns against a reused backend never collide. */
export function uniqueEmail(label: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `e2e-${label}-${Date.now()}-${random}@example.test`;
}

/** The first http(s) URL in an email body. */
export function linkFrom(text: string): string {
  const match = /https?:\/\/\S+/.exec(text);
  if (!match) throw new Error(`No link in "${text}"`);
  return match[0];
}

/** Fills the sign-in form on the current page and submits it. */
export async function submitLogin(page: Page, email: string, password: string): Promise<void> {
  await page.getByLabel("E-mail adresa").fill(email);
  await page.getByLabel(/^Lozinka/).fill(password);
  await page.getByRole("button", { name: "Prijavi se", exact: true }).click();
}

/** The header's account menu; it names the signed-in address. */
export function accountMenu(page: Page, email: string) {
  return page.getByRole("button", { name: `Račun: ${email}` });
}

/** Registers through the UI, opens the verification link from the captured email, ends signed in. */
export async function signUpVerified(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/registracija");
  await page.getByLabel("E-mail adresa").fill(email);
  await page.getByLabel(/^Lozinka/).fill(password);
  await page.getByRole("button", { name: "Otvori račun" }).click();
  // Registration signs the account in and leaves the page; the email is sent before the answer
  await expect(accountMenu(page, email)).toBeVisible();

  const message = await latestEmail(email);
  await page.goto(linkFrom(message.text));
  await expect(page.getByRole("heading", { name: "Adresa je potvrđena." })).toBeVisible();
}

// In the run's output folder, which Playwright empties before each run; specs load it with test.use
export const SHARED_ACCOUNT_STATE = "test-results/shared-account.json";
const SHARED_PASSWORD = "Lozinka-e2e-1";
const SHARED_PRODUCT_INDEX = 2;
const TEN_PERCENT_OFF = 0.9;

/**
 * Cookies of one verified account with a saved product and one unread price drop, made once per
 * run by the "shared-account" setup project for the accessibility and keyboard specs in both
 * projects: a sign-up per spec and project would cross the API's per-IP sign-in and email limits.
 */
export async function createSharedAccount(browser: Browser): Promise<void> {
  const context = await browser.newContext({ baseURL: WEB_URL });
  const page = await context.newPage();

  const response = await page.request.get("/api/products?q=nordvik");
  const { items } = (await response.json()) as {
    items: { id: string; title: string; priceCents: number }[];
  };
  const product = items[SHARED_PRODUCT_INDEX];
  if (!product) throw new Error("The demo seed has too few nordvik products");

  await signUpVerified(page, uniqueEmail("shared"), SHARED_PASSWORD);
  await page.goto(`/proizvod/${product.id}`);
  const saved = page.waitForResponse(
    (answer) =>
      answer.url().includes(`/api/wishlist/${product.id}`) && answer.request().method() === "PUT",
  );
  await page.getByRole("button", { name: `Spremi na listu želja: ${product.title}` }).click();
  expect((await saved).ok()).toBe(true);
  await dropPrice(product.id, Math.round(product.priceCents * TEN_PERCENT_OFF));

  await context.storageState({ path: SHARED_ACCOUNT_STATE });
  await context.close();
}
