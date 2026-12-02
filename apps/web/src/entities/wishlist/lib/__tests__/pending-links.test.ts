import type { LinkJobDto } from "@storeseeker/shared";
import { describe, expect, it } from "vitest";
import { activeLinkIds, settledSince } from "../pending-links";

const job = (id: string, status: LinkJobDto["status"]): LinkJobDto => ({
  id,
  url: `https://www.links.hr/hr/mobitel-${id}-0103011711`,
  status,
  queuePosition: status === "queued" ? 0 : null,
  error: status === "failed" ? "not_found" : null,
  createdAt: "2026-12-02T16:00:00Z",
  workerOnline: true,
});

describe("activeLinkIds", () => {
  it("keeps the links that still wait or run", () => {
    expect([
      ...activeLinkIds([job("a", "queued"), job("b", "running"), job("c", "failed")]),
    ]).toEqual(["a", "b"]);
  });
});

describe("settledSince", () => {
  it("sees a link that left the pending list, the one that became a wishlist item", () => {
    expect(settledSince(new Set(["a"]), [])).toBe(true);
  });

  it("sees a link that failed", () => {
    expect(settledSince(new Set(["a"]), [job("a", "failed")])).toBe(true);
  });

  it("says nothing while every link still waits or runs", () => {
    expect(settledSince(new Set(["a", "b"]), [job("a", "running"), job("b", "queued")])).toBe(
      false,
    );
  });

  it("says nothing about a link that was never active here", () => {
    expect(settledSince(new Set(), [job("c", "failed")])).toBe(false);
  });
});
