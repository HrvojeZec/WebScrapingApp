import type { ScrapeJobDto } from "@storeseeker/shared";
import { describe, expect, it } from "vitest";
import { describeTrack } from "../describe-track";

const job = (overrides: Partial<ScrapeJobDto>): ScrapeJobDto => ({
  id: "6744a1f0c2b9e1a2b3c4d5e6",
  kind: "categories",
  source: "request",
  status: "queued",
  categories: ["konzole"],
  perStore: [],
  createdAt: "2026-12-02T16:00:00Z",
  startedAt: null,
  finishedAt: null,
  queuePosition: 0,
  workerOnline: true,
  ...overrides,
});

describe("describeTrack", () => {
  // The worker runs on a home computer; the category is tracked, the crawl just waits
  it("says the first crawl waits for the worker while it is off", () => {
    expect(describeTrack(job({ workerOnline: false }))).toBe(
      "Kategorija je dodana. Prvi obilazak čeka u redu i krenut će kad se radnik pokrene.",
    );
  });

  it("says a queued crawl starts in its turn", () => {
    expect(describeTrack(job({ queuePosition: 2 }))).toBe(
      "Kategorija je dodana. Prvi obilazak kreće čim dođe na red.",
    );
  });

  it("says how the first crawl went", () => {
    expect(describeTrack(job({ status: "running" }))).toMatch(/^Obilazim trgovine/);
    expect(describeTrack(job({ status: "succeeded" }))).toBe(
      "Kategorija se prati i proizvodi su spremljeni.",
    );
    expect(describeTrack(job({ status: "failed" }))).toMatch(/prvi obilazak nije uspio/);
  });
});
