import { defineConfig, devices } from "@playwright/test";
import { API_URL, WEB_URL } from "./e2e/support/urls";

const CI = Boolean(process.env.CI);
// The first run downloads mongod (about 600 MB)
const SERVER_START_MS = 180_000;

export default defineConfig({
  testDir: "e2e",
  // Sign-ins and the API's limits share one backend, so tests run one at a time
  workers: 1,
  fullyParallel: false,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [["line"], ["html", { open: "never" }]] : [["line"]],
  use: {
    baseURL: WEB_URL,
    locale: "hr-HR",
    timezoneId: "Europe/Zagreb",
    // Stable flows; the accessibility spec checks both settings on its own
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
  projects: [
    {
      // One account for the accessibility and keyboard specs (support/account.ts)
      name: "shared-account",
      testMatch: "shared-account.setup.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "desktop",
      dependencies: ["shared-account"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile-360",
      dependencies: ["shared-account"],
      testMatch: "a11y.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 360, height: 740 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      command: "npm run e2e:backend -w @storeseeker/api",
      url: `${API_URL}/api/health`,
      timeout: SERVER_START_MS,
      reuseExistingServer: !CI,
    },
    {
      // pretest:e2e builds the web (and shared) first: built here, it would rebuild shared while
      // the backend's pre-script writes the same dist
      command: "npm run preview -w @storeseeker/web -- --port 4174 --strictPort",
      url: WEB_URL,
      timeout: SERVER_START_MS,
      reuseExistingServer: !CI,
      env: { API_PROXY_TARGET: API_URL },
    },
  ],
});
