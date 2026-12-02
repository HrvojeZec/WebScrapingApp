import { expect, test, type Page } from "@playwright/test";
import { accountMenu, linkFrom, submitLogin, uniqueEmail } from "./support/account";
import { latestEmail } from "./support/control";

const PASSWORD = "Lozinka-e2e-1";
const NEW_PASSWORD = "Nova-lozinka-e2e-2";
const WRONG_CREDENTIALS = "Pogrešan e-mail ili lozinka.";
const RETURN_TO = "/pretraga?q=nordvik";

// A retry signs up again on the same backend: past the API's per-IP sign-in and email limits it
// would fail with 429 and leave the other account specs none either
test.describe.configure({ retries: 0 });

async function logOut(page: Page, email: string) {
  await accountMenu(page, email).click();
  await page.getByRole("menuitem", { name: "Odjava" }).click();
  await expect(page.getByText("Odjavljen si.")).toBeVisible();
}

// One account from sign-up to deletion: each step needs the state the one before left, and
// sign-ins and emails share the API's per-IP limits with the other specs
test("an account signs up, verifies, resets its password, signs in again and is deleted", async ({
  page,
}) => {
  const email = uniqueEmail("auth");

  await test.step("registration says a verification email was sent", async () => {
    await page.goto("/registracija");
    await page.getByLabel("E-mail adresa").fill(email);
    await page.getByLabel(/^Lozinka/).fill(PASSWORD);
    await page.getByRole("button", { name: "Otvori račun" }).click();

    await expect(
      page.getByText("Račun je otvoren. Poslali smo ti e-mail za potvrdu adrese."),
    ).toBeVisible();
    await expect(accountMenu(page, email)).toBeVisible();
  });

  await test.step("the link from the email verifies the address", async () => {
    const message = await latestEmail(email);
    expect(message.subject).toBe("Potvrdi e-mail adresu za StoreSeeker");

    await page.goto(linkFrom(message.text));

    await expect(page.getByRole("heading", { name: "Adresa je potvrđena." })).toBeVisible();
    await page.goto("/racun");
    await expect(page.getByText("Adresa je potvrđena.")).toBeVisible();
  });

  await test.step("a forgotten password is replaced through the emailed link", async () => {
    await logOut(page, email);
    await page.goto("/zaboravljena-lozinka");
    await page.getByLabel("E-mail adresa").fill(email);
    await page.getByRole("button", { name: "Pošalji poveznicu" }).click();
    await expect(page.getByText(/^Ako račun s tom adresom postoji, poslali smo/)).toBeVisible();

    const message = await latestEmail(email);
    expect(message.subject).toBe("Nova lozinka za StoreSeeker");
    await page.goto(linkFrom(message.text));
    await page.getByLabel(/^Nova lozinka/).fill(NEW_PASSWORD);
    await page.getByRole("button", { name: "Spremi lozinku" }).click();

    await expect(page.getByText("Lozinka je promijenjena. Prijavljen si.")).toBeVisible();
    await expect(accountMenu(page, email)).toBeVisible();
  });

  await test.step("the old password and an unknown address get the same error", async () => {
    await logOut(page, email);
    await page.goto(RETURN_TO);
    await page.getByRole("link", { name: "Prijava", exact: true }).click();
    await expect(page).toHaveURL(/\/prijava\?next=/);

    await submitLogin(page, email, PASSWORD);
    await expect(page.getByRole("alert").filter({ hasText: WRONG_CREDENTIALS })).toBeVisible();

    await submitLogin(page, uniqueEmail("nobody"), PASSWORD);
    await expect(page.getByRole("alert").filter({ hasText: WRONG_CREDENTIALS })).toBeVisible();
  });

  await test.step("signing in with the new password returns to the page it started from", async () => {
    await submitLogin(page, email, NEW_PASSWORD);

    await expect(page).toHaveURL(RETURN_TO);
    await expect(accountMenu(page, email)).toBeVisible();
  });

  await test.step("deleting the account signs it out, and it can no longer sign in", async () => {
    await page.goto("/racun");
    await page.getByRole("button", { name: "Obriši račun", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Obrisati račun?" });
    await dialog.getByLabel("Lozinka").fill(NEW_PASSWORD);
    await dialog.getByRole("button", { name: "Obriši račun zauvijek" }).click();

    await expect(page.getByText("Račun je obrisan.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Prijava", exact: true })).toBeVisible();

    await page.goto("/prijava");
    await submitLogin(page, email, NEW_PASSWORD);
    await expect(page.getByRole("alert").filter({ hasText: WRONG_CREDENTIALS })).toBeVisible();
  });
});
