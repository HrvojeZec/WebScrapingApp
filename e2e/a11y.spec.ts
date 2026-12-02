import { expect, test, type Page } from "@playwright/test";
import { SHARED_ACCOUNT_STATE } from "./support/account";
import {
  A11Y_PAGES,
  expectImagesDescribed,
  expectNoClippedText,
  expectNoHorizontalOverflow,
  expectNoRunningAnimations,
  expectNoSeriousViolations,
  pagePath,
  motionDuring,
  waitForFiniteAnimations,
} from "./support/a11y";
import { waitForResults } from "./support/results";

// Decision 7: the flows run with reduced motion; this spec checks both settings
const MOTION_SETTINGS = ["no-preference", "reduce"] as const;
const SAVE_HEART = /^Spremi na listu želja: /;
// Longer than the heart's pop (MOTION.duration.base)
const POP_WATCH_MS = 600;
// Computed transforms of an element that does not move
const STILL = ["none", "matrix(1, 0, 0, 1, 0, 0)"];

const bell = (page: Page) => page.getByRole("banner").getByRole("button", { name: /^Obavijesti/ });

async function checkPage(page: Page, label: string, reducedMotion: boolean): Promise<void> {
  // Before any wait, which would let a short animation end unseen
  if (reducedMotion) await expectNoRunningAnimations(page);
  await waitForFiniteAnimations(page);
  await expectNoSeriousViolations(page, label);
  await expectNoHorizontalOverflow(page);
  await expectNoClippedText(page);
  await expectImagesDescribed(page);
}

for (const motion of MOTION_SETTINGS) {
  const reduced = motion === "reduce";

  test.describe(`motion ${motion}`, () => {
    test.use({ contextOptions: { reducedMotion: motion } });

    for (const entry of A11Y_PAGES.filter((candidate) => !candidate.signedIn)) {
      test(`${entry.name} as a guest`, async ({ page, request }) => {
        await page.goto(await pagePath(request, entry.path));
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        await checkPage(page, `${entry.name}, ${motion}`, reduced);
      });
    }

    test("the home page with more categories open", async ({ page }) => {
      await page.goto("/");
      const toggle = page.getByRole("button", { name: "Još kategorija" });
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByRole("button", { name: /^Dodaj u praćenje: / }).first()).toBeVisible();

      await checkPage(page, `još kategorija, ${motion}`, reduced);
    });

    test.describe("signed in", () => {
      test.use({ storageState: SHARED_ACCOUNT_STATE });

      for (const entry of A11Y_PAGES.filter((candidate) => candidate.signedIn)) {
        test(entry.name, async ({ page, request }) => {
          await page.goto(await pagePath(request, entry.path));
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

          await checkPage(page, `${entry.name}, ${motion}`, reduced);
        });
      }

      test("the open bell", async ({ page }) => {
        await page.goto("/");
        await bell(page).click();
        await expect(page.getByRole("dialog", { name: "Obavijesti" })).toBeVisible();

        await checkPage(page, `otvoreno zvonce, ${motion}`, reduced);
      });

      test("the wishlist link's name is its text with the count", async ({ page }) => {
        await page.goto("/");
        const link = page.getByRole("banner").getByRole("link", { name: /^Lista želja/ });

        await expect(link).toHaveAccessibleName(/^Lista želja – spremljeno proizvoda: \d+$/);
      });

      test("the bell's badge leaves the logo uncovered", async ({ page }) => {
        await page.goto("/");
        const badge = bell(page).getByText(/^\d+\+?$/);
        await expect(badge).toBeVisible();
        const logo = page.getByRole("link", { name: "StoreSeeker, početna stranica" });

        const [a, b] = [(await logo.boundingBox())!, (await badge.boundingBox())!];
        const overlap = a.x < b.x + b.width && b.x < a.x + a.width;
        const sameRow = a.y < b.y + b.height && b.y < a.y + a.height;
        expect(overlap && sameRow, "badge over the logo").toBe(false);
      });

      if (reduced) {
        test("a heart click runs no animation and no sparks", async ({ page }) => {
          await page.goto("/pretraga?q=nordvik");
          await waitForResults(page);
          const hearts = page.getByRole("main").getByRole("button", { name: SAVE_HEART });
          // By position: the same title is sold in several stores, and once pressed the heart
          // would leave a `pressed: false` locator
          const index = await hearts.evaluateAll((all) =>
            all.findIndex((heart) => heart.getAttribute("aria-pressed") === "false"),
          );
          expect(index, "an unsaved heart").toBeGreaterThanOrEqual(0);
          const heart = hearts.nth(index);
          // The span around the icon is what the pop scales
          const icon = heart.locator("svg").locator("xpath=..");

          const seen = await motionDuring(icon, () => heart.click(), POP_WATCH_MS);

          expect(seen.transforms.filter((transform) => !STILL.includes(transform))).toEqual([]);
          expect(seen.canvases, "spark canvases").toBe(0);
          await expectNoRunningAnimations(page);
          await expect(heart).toHaveAttribute("aria-pressed", "true");
        });
      }
    });
  });
}
