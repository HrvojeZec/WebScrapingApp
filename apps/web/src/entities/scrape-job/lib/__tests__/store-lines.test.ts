import type { StoreDto, StoreJobDto } from "@storeseeker/shared";
import { describe, expect, it } from "vitest";
import { jobStoreLines } from "../store-lines";

describe("jobStoreLines", () => {
  const stores: StoreDto[] = [
    {
      slug: "harveynorman",
      name: "Harvey Norman",
      baseUrl: "https://www.harveynorman.hr",
      lastCrawledAt: null,
      lastRunStatus: null,
    },
  ];

  it("names each store of the job and says how it went", () => {
    const perStore: StoreJobDto[] = [
      { storeSlug: "harveynorman", status: "ok", pages: 3, products: 21, error: null },
      { storeSlug: "demo-a", status: "running", pages: 0, products: 0, error: null },
    ];
    expect(jobStoreLines(perStore, stores)).toEqual([
      { storeSlug: "harveynorman", name: "Harvey Norman", text: "21 proizvod" },
      { storeSlug: "demo-a", name: "demo-a", text: "osvježava se" },
    ]);
  });
});
