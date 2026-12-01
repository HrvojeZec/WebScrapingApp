import { describe, expect, it } from "vitest";
import { badgeText, notificationText } from "../notification-text";
import { notification } from "./fixtures";

// Intl puts a no-break space before €
const NBSP = " ";

describe("notificationText", () => {
  it("names the product and shows the old and the new price", () => {
    const text = notificationText(
      notification("a", { product: { title: "TCL 55P755" }, previousPriceCents: 100000 }),
    );
    expect(text.title).toBe("TCL 55P755");
    expect(text.change).toBe(`1.000,00${NBSP}€ → 899,00${NBSP}€`);
  });

  it("has no note without a target price", () => {
    expect(notificationText(notification("a")).note).toBeNull();
  });

  // The API only notifies an item with a target once the price is at or below it
  it("says the target price was reached when the item had one", () => {
    expect(notificationText(notification("a", { targetPriceCents: 90000 })).note).toBe(
      "Ciljna cijena dosegnuta",
    );
  });
});

describe("badgeText", () => {
  it("shows no badge without unread notifications", () => {
    expect(badgeText(0, 9)).toBeNull();
  });

  it("shows the number up to the maximum", () => {
    expect(badgeText(3, 9)).toBe("3");
    expect(badgeText(9, 9)).toBe("9");
  });

  it("caps a larger number with a plus", () => {
    expect(badgeText(10, 9)).toBe("9+");
  });
});
