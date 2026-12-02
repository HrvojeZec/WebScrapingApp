import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const launch = vi.hoisted(() => vi.fn());

vi.mock("puppeteer", () => ({
  default: { launch },
  TimeoutError: class TimeoutError extends Error {},
}));

import { launchPuppeteer } from "../puppeteer-port";

const launchArgs = (): string[] => (launch.mock.calls[0]?.[0] as { args?: string[] }).args ?? [];

describe("launchPuppeteer", () => {
  beforeEach(() => {
    launch.mockReset();
    launch.mockResolvedValue({ connected: true });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("keeps Chrome's sandbox when PUPPETEER_NO_SANDBOX is not set", async () => {
    vi.stubEnv("PUPPETEER_NO_SANDBOX", undefined);
    await launchPuppeteer();
    expect(launch).toHaveBeenCalledOnce();
    expect(launchArgs()).not.toContain("--no-sandbox");
  });

  test("turns the sandbox off with PUPPETEER_NO_SANDBOX=1", async () => {
    vi.stubEnv("PUPPETEER_NO_SANDBOX", "1");
    await launchPuppeteer();
    expect(launchArgs()).toContain("--no-sandbox");
  });

  test("any other value keeps the sandbox", async () => {
    vi.stubEnv("PUPPETEER_NO_SANDBOX", "0");
    await launchPuppeteer();
    expect(launchArgs()).not.toContain("--no-sandbox");
  });
});
