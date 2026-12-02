import AxeBuilder from "@axe-core/playwright";
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

// Decision 9: WCAG 2.0 and 2.1, levels A and AA
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const FAILING_IMPACTS = new Set(["serious", "critical"]);
// CSS properties whose transition moves an element
const MOVING_PROPERTIES = ["transform", "translate", "scale", "rotate"];
// Sub-pixel layout rounds scrollWidth up
const ROUNDING_PX = 1;

/** axe with the tags of decision 9; fails on serious and critical, prints the rest. */
export async function expectNoSeriousViolations(page: Page, label: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const describe = (violation: (typeof violations)[number]) =>
    `${violation.impact} ${violation.id}: ${violation.help}\n` +
    violation.nodes.map((node) => `    ${node.target.join(" ")}`).join("\n");

  const minor = violations.filter((violation) => !FAILING_IMPACTS.has(violation.impact ?? ""));
  if (minor.length > 0) console.log(`[axe] ${label}\n  ${minor.map(describe).join("\n  ")}`);

  const failing = violations.filter((violation) => FAILING_IMPACTS.has(violation.impact ?? ""));
  expect(failing.map(describe), `axe on ${label}`).toEqual([]);
}

/** Decision 10. */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, "page wider than the viewport").toBeLessThanOrEqual(clientWidth);
}

/** A visible element with its own text that hides part of it without an ellipsis (decision 10). */
export async function expectNoClippedText(page: Page): Promise<void> {
  const clipped = await page.evaluate((rounding) => {
    const hides = (value: string) => value === "hidden" || value === "clip";
    const found: string[] = [];
    for (const element of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
      const ownText = Array.from(element.childNodes).some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      );
      if (!ownText) continue;
      const style = getComputedStyle(element);
      // Visually hidden text (1 px box) is for screen readers and clipped on purpose
      if (element.clientWidth <= 1 || style.visibility === "hidden") continue;
      if (!hides(style.overflowX) || style.textOverflow === "ellipsis") continue;
      if (element.scrollWidth > element.clientWidth + rounding) {
        found.push(`${element.tagName.toLowerCase()}.${element.className}: "${element.innerText}"`);
      }
    }
    return found;
  }, ROUNDING_PX);
  expect(clipped, "text cut off").toEqual([]);
}

/** Waits for fades and pops to end, so axe does not measure a half-faded colour; loops go on. */
export async function waitForFiniteAnimations(page: Page): Promise<void> {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
}

/** Every image has alt text, or alt="" inside a part hidden from screen readers. */
export async function expectImagesDescribed(page: Page): Promise<void> {
  const undescribed = await page.evaluate(() =>
    Array.from(document.images)
      .filter((image) => {
        const alt = image.getAttribute("alt");
        if (alt === null) return true;
        return alt.trim() === "" && !image.closest('[aria-hidden="true"]');
      })
      .map((image) => image.currentSrc || image.src),
  );
  expect(undescribed, "images without alt text").toEqual([]);
}

/**
 * Review Focus 5: no running animation once loaders are gone. One look, not a wait: a fade or a
 * pop that runs despite reduced motion ends within a second and would pass a wait. A CSS
 * transition counts only when it moves the element: a colour easing in (a button enabled once the
 * session is known) is not motion.
 */
export async function expectNoRunningAnimations(page: Page): Promise<void> {
  // Skeletons pulse while the part they stand for loads (the chart's chunk), like a Loader
  await expect(
    page.locator('[aria-busy="true"], .mantine-Loader-root, .mantine-Skeleton-root'),
  ).toHaveCount(0);
  const running = await page.evaluate(
    (moving) =>
      document
        .getAnimations()
        .filter((animation) => animation.playState === "running")
        .filter(
          (animation) =>
            !(animation instanceof CSSTransition) || moving.includes(animation.transitionProperty),
        )
        .map((animation) => {
          const target = (animation.effect as KeyframeEffect | null)?.target;
          const name =
            animation instanceof CSSAnimation
              ? animation.animationName
              : animation instanceof CSSTransition
                ? `transition ${animation.transitionProperty}`
                : animation.constructor.name;
          return `${name} on ${target?.tagName.toLowerCase()}.${target?.className}`;
        }),
    MOVING_PROPERTIES,
  );
  expect(running, "animations running").toEqual([]);
}

/**
 * What moves while `action` runs and for `ms` after it, frame by frame: every transform `target`
 * shows, and the most spark canvases on the page at once. motion animates `scale` from JavaScript
 * and ClickSpark draws on a canvas, so neither appears in document.getAnimations().
 */
export async function motionDuring(
  target: Locator,
  action: () => Promise<void>,
  ms: number,
): Promise<{ transforms: string[]; canvases: number }> {
  const sampled = target.evaluate(
    (element, duration) =>
      new Promise<{ transforms: string[]; canvases: number }>((resolve) => {
        const transforms = new Set<string>();
        let canvases = 0;
        const end = performance.now() + duration;
        const frame = () => {
          transforms.add(getComputedStyle(element).transform);
          canvases = Math.max(canvases, document.querySelectorAll("canvas").length);
          if (performance.now() < end) requestAnimationFrame(frame);
          else resolve({ transforms: Array.from(transforms), canvases });
        };
        requestAnimationFrame(frame);
      }),
    ms,
  );
  await action();
  return sampled;
}

// Product ids differ per database, so this path is resolved at run time by pagePath
const FIRST_NORDVIK_PRODUCT = "/proizvod/:first-nordvik";

/** The pages of decision 9, with how to reach each (some need a signed-in user). */
export const A11Y_PAGES: { name: string; path: string; signedIn: boolean }[] = [
  { name: "početna", path: "/", signedIn: false },
  { name: "pretraga", path: "/pretraga?q=nordvik", signedIn: false },
  // Finds nothing and offers the smartwatch category, which no spec adds to the crawl
  { name: "pretraga bez rezultata", path: "/pretraga?q=smartwatch", signedIn: false },
  { name: "proizvod", path: FIRST_NORDVIK_PRODUCT, signedIn: false },
  { name: "prijava", path: "/prijava", signedIn: false },
  { name: "registracija", path: "/registracija", signedIn: false },
  { name: "lista želja", path: "/lista-zelja", signedIn: true },
  { name: "lista želja, po poveznici", path: "/lista-zelja?tab=poveznice", signedIn: true },
  { name: "račun", path: "/racun", signedIn: true },
  { name: "kako prikupljamo podatke", path: "/kako-prikupljamo-podatke", signedIn: false },
  { name: "privatnost", path: "/privatnost", signedIn: false },
  { name: "404", path: "/nema-te-stranice", signedIn: false },
];

/** The URL to open for an A11Y_PAGES path. */
export async function pagePath(request: APIRequestContext, path: string): Promise<string> {
  if (path !== FIRST_NORDVIK_PRODUCT) return path;
  const response = await request.get("/api/products?q=nordvik");
  const { items } = (await response.json()) as { items: { id: string }[] };
  if (!items[0]) throw new Error("The demo seed has no nordvik product");
  return `/proizvod/${items[0].id}`;
}
