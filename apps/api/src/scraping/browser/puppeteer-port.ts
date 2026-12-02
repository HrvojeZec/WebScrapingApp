import puppeteer, { TimeoutError, type Page } from "puppeteer";
import type { BrowserPort, PagePort, PageSetup } from "./ports";

// Thin on purpose: the browser source holds the rules and is tested with fakes; this file is
// covered by the manual live check

// Runs in the page before its own scripts; a string, as the API is compiled without DOM types
const SERVICE_WORKERS_OFF = `if (self.ServiceWorkerContainer) {
  ServiceWorkerContainer.prototype.register = () =>
    Promise.reject(new DOMException("Service workers are off", "SecurityError"));
}`;

function pagePort(page: Page): PagePort {
  return {
    async goto(url, timeoutMs) {
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: timeoutMs });
      if (!response) return null;
      return { status: response.status(), url: response.url(), headers: response.headers() };
    },
    async waitForSelector(selector, timeoutMs) {
      try {
        await page.waitForSelector(selector, { timeout: timeoutMs });
        return true;
      } catch (error) {
        if (error instanceof TimeoutError) return false;
        throw error;
      }
    },
    count: (selector) => page.$$eval(selector, (elements) => elements.length),
    content: () => page.content(),
    close: () => page.close(),
  };
}

/** A headless Chrome without stealth: it says who it is, like the HTTP client. */
export async function launchPuppeteer(): Promise<BrowserPort> {
  // Puppeteer's own Ctrl+C handler kills Chrome and calls process.exit(130), which would skip the
  // worker's shutdown (job status, browser.close(), mongoose.disconnect())
  const browser = await puppeteer.launch({
    headless: true,
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
    // Only the Docker worker sets it: Chrome runs as a user without the kernel features its
    // sandbox needs, and the container is the isolation boundary there
    args: process.env.PUPPETEER_NO_SANDBOX === "1" ? ["--no-sandbox"] : [],
  });
  return {
    connected: () => browser.connected,
    async newPage({ userAgent, blockRequest }: PageSetup) {
      const page = await browser.newPage();
      await page.setUserAgent(userAgent);
      await page.setExtraHTTPHeaders({ "Accept-Language": "hr" });
      // A shop's service worker (Emmezeta's PWA) answers every page after the first itself, so
      // goto() gets no response and its requests skip the filter below. When it takes over the
      // first page, the app reloads it: a second page load outside the queue. So none registers
      await page.evaluateOnNewDocument(SERVICE_WORKERS_OFF);
      await page.setBypassServiceWorker(true);
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        if (request.isInterceptResolutionHandled()) return;
        const blocked = blockRequest({ url: request.url(), resourceType: request.resourceType() });
        // A page closed mid-request must not become an unhandled rejection in the worker
        (blocked ? request.abort() : request.continue()).catch(() => {});
      });
      return pagePort(page);
    },
    close: () => browser.close(),
  };
}
