import { describe, expect, it } from "vitest";
import { notification, notifications } from "@/entities/notification/lib/__tests__/fixtures";
import { withAllRead, withRead } from "../read-cache";

describe("withRead", () => {
  it("marks only the given notifications read", () => {
    const result = withRead(
      notifications(notification("a"), notification("b"), notification("c")),
      new Set(["b"]),
    );
    expect(result.items.map((item) => item.read)).toEqual([false, true, false]);
  });

  it("recounts the unread ones", () => {
    const result = withRead(
      notifications(notification("a"), notification("b"), notification("c", { read: true })),
      new Set(["a"]),
    );
    expect(result.unreadCount).toBe(1);
  });

  // Older unread ones beyond the newest 30 are counted by the API but not listed
  it("lowers the API's count by the listed ones it marked, keeping unread ones not listed", () => {
    const list = { ...notifications(notification("a"), notification("b")), unreadCount: 12 };
    expect(withRead(list, new Set(["a"])).unreadCount).toBe(11);
  });

  it("does not count an already read or unknown id", () => {
    const list = notifications(notification("a", { read: true }), notification("b"));
    expect(withRead(list, new Set(["a", "z"])).unreadCount).toBe(1);
  });

  it("leaves the list it was given as it was", () => {
    const original = notifications(notification("a"), notification("b"));
    const before = structuredClone(original);
    withRead(original, new Set(["a"]));
    expect(original).toEqual(before);
  });
});

describe("withAllRead", () => {
  it("marks every notification read and counts none", () => {
    const result = withAllRead({
      ...notifications(notification("a"), notification("b", { read: true })),
      unreadCount: 12,
    });
    expect(result.items.every((item) => item.read)).toBe(true);
    expect(result.unreadCount).toBe(0);
  });

  it("leaves the list it was given as it was", () => {
    const original = notifications(notification("a"));
    const before = structuredClone(original);
    withAllRead(original);
    expect(original).toEqual(before);
  });
});
