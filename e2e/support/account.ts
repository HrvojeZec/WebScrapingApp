import { expect, type Page } from "@playwright/test";
import { latestEmail } from "./control";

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
