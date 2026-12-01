import { describe, expect, test } from "vitest";
import type { CrawlStatus, ProductCheckStatus, StoreJobStatus } from "@storeseeker/shared";
import { jobStatusFrom, storeStatusFrom, storeStatusFromChecks } from "../job-status";

describe("storeStatusFrom", () => {
  test.each<[CrawlStatus[], CrawlStatus]>([
    [[], "error"],
    [["ok", "ok"], "ok"],
    [["ok", "error"], "partial"],
    [["partial", "blocked"], "partial"],
    [["error", "blocked"], "blocked"],
    [["blocked"], "blocked"],
    [["error", "error"], "error"],
  ])("%j gives %s", (runs, expected) => {
    expect(storeStatusFrom(runs)).toBe(expected);
  });
});

describe("jobStatusFrom", () => {
  test.each<[StoreJobStatus[], string]>([
    [["ok"], "succeeded"],
    [["ok", "ok"], "succeeded"],
    [["ok", "error"], "partial"],
    [["partial"], "partial"],
    [["blocked", "error"], "failed"],
    [["error"], "failed"],
    [[], "failed"],
  ])("%j gives %s", (perStore, expected) => {
    expect(jobStatusFrom(perStore)).toBe(expected);
  });
});

describe("storeStatusFromChecks", () => {
  test.each<[ProductCheckStatus[], CrawlStatus]>([
    // A shop whose wishlisted products were all left for the next job has nothing to fail
    [[], "ok"],
    [["ok", "gone", "skipped"], "ok"],
    [["skipped"], "ok"],
    [["ok", "error"], "partial"],
    [["gone", "blocked"], "partial"],
    [["skipped", "blocked"], "blocked"],
    [["error", "blocked"], "blocked"],
    [["error"], "error"],
  ])("%j gives %s", (checks, expected) => {
    expect(storeStatusFromChecks(checks)).toBe(expected);
  });
});
