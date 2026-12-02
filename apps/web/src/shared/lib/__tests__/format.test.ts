import { describe, expect, it } from "vitest";
import {
  formatCount,
  formatDate,
  formatDateTime,
  formatDiscount,
  formatPercentChange,
  formatPrice,
  formatPriceChange,
  formatDayTime,
  formatList,
  formatRelativeTime,
  formatTime,
} from "../format";

// Intl puts a no-break space before € and %, so a price never wraps away from its currency
const NBSP = " ";

describe("formatPrice", () => {
  it("formats cents as euros in the Croatian format", () => {
    expect(formatPrice(103999)).toBe(`1.039,99${NBSP}€`);
    expect(formatPrice(99900)).toBe(`999,00${NBSP}€`);
  });

  it("keeps the cents of a price under one euro", () => {
    expect(formatPrice(99)).toBe(`0,99${NBSP}€`);
  });
});

describe("formatDate", () => {
  it("formats a date in the Croatian format", () => {
    expect(formatDate("2026-11-24T10:42:00Z")).toBe("24. 11. 2026.");
  });

  it("uses the Zagreb day, not the UTC one", () => {
    expect(formatDate("2026-11-24T23:30:00Z")).toBe("25. 11. 2026.");
  });

  it("takes a Date as well", () => {
    expect(formatDate(new Date("2026-07-01T08:00:00Z"))).toBe("1. 7. 2026.");
  });
});

describe("formatDateTime", () => {
  it("joins the date and the Zagreb time with 'u'", () => {
    expect(formatDateTime("2026-11-24T10:42:00Z")).toBe("24. 11. 2026. u 11:42");
  });

  it("follows summer time", () => {
    expect(formatDateTime("2026-07-01T08:05:00Z")).toBe("1. 7. 2026. u 10:05");
  });
});

describe("formatDiscount", () => {
  it("shows a discount as a negative percentage with a real minus sign", () => {
    expect(formatDiscount(12)).toBe(`−12${NBSP}%`);
  });

  it("rounds to whole percent", () => {
    expect(formatDiscount(12.6)).toBe(`−13${NBSP}%`);
  });

  it("never shows a minus zero", () => {
    expect(formatDiscount(0)).toBe(`0${NBSP}%`);
    expect(formatDiscount(0.4)).toBe(`0${NBSP}%`);
  });
});

describe("formatTime", () => {
  it("gives hours and minutes in Zagreb time", () => {
    expect(formatTime("2026-11-25T16:40:00Z")).toBe("17:40");
    expect(formatTime("2026-07-01T06:05:00Z")).toBe("08:05");
  });
});

describe("formatCount", () => {
  it("groups thousands with a dot", () => {
    expect(formatCount(42)).toBe("42");
    expect(formatCount(1021)).toBe("1.021");
  });
});

describe("formatPriceChange", () => {
  it("signs a drop with a real minus and a rise with a plus", () => {
    expect(formatPriceChange(-10100)).toBe(`−101,00${NBSP}€`);
    expect(formatPriceChange(4000)).toBe(`+40,00${NBSP}€`);
  });

  it("shows no change without a sign", () => {
    expect(formatPriceChange(0)).toBe(`0,00${NBSP}€`);
  });
});

describe("formatPercentChange", () => {
  it("keeps one decimal and the sign", () => {
    expect(formatPercentChange(-10.1)).toBe(`−10,1${NBSP}%`);
    expect(formatPercentChange(5)).toBe(`+5${NBSP}%`);
  });

  it("shows no change without a sign", () => {
    expect(formatPercentChange(0)).toBe(`0${NBSP}%`);
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms);
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;

  it("says 'upravo' under a minute, and for a time a little ahead of this clock", () => {
    expect(formatRelativeTime(ago(30_000), now)).toBe("upravo");
    expect(formatRelativeTime(ago(-5_000), now)).toBe("upravo");
  });

  it("counts minutes under an hour", () => {
    expect(formatRelativeTime(ago(5 * MINUTE), now)).toBe("prije 5 min");
    expect(formatRelativeTime(ago(59 * MINUTE), now)).toBe("prije 59 min");
  });

  it("counts hours under a day", () => {
    expect(formatRelativeTime(ago(2 * HOUR), now)).toBe("prije 2 h");
    expect(formatRelativeTime(ago(23 * HOUR), now)).toBe("prije 23 h");
  });

  it("says 'jučer' for the day before in Zagreb", () => {
    expect(formatRelativeTime(ago(26 * HOUR), now)).toBe("jučer");
  });

  // 2026-11-29T22:30Z is 29. 11. 23:30 in Zagreb: under 48 hours ago, but two days before 1. 12.
  it("gives the date for anything older", () => {
    expect(formatRelativeTime(ago(3 * 24 * HOUR), now)).toBe("28. 11. 2026.");
    expect(formatRelativeTime("2026-11-29T22:30:00Z", now)).toBe("29. 11. 2026.");
  });

  it("takes a string as well", () => {
    expect(formatRelativeTime("2026-12-01T11:55:00Z", now)).toBe("prije 5 min");
  });
});

describe("formatDayTime", () => {
  const now = new Date("2026-12-02T12:00:00Z");

  it("says danas for the same Zagreb day", () => {
    expect(formatDayTime("2026-12-02T10:50:00Z", now)).toBe("danas u 11:50");
  });

  it("says jučer for the Zagreb day before", () => {
    // Still 1 December in UTC, already 2 December in Zagreb
    expect(formatDayTime("2026-12-01T23:30:00Z", now)).toBe("danas u 00:30");
    expect(formatDayTime("2026-12-01T10:50:00Z", now)).toBe("jučer u 11:50");
  });

  it("gives the date for anything older", () => {
    expect(formatDayTime("2026-11-24T10:42:00Z", now)).toBe("24. 11. 2026. u 11:42");
  });
});

describe("formatList", () => {
  it("joins the last two with i", () => {
    expect(formatList(["Links", "Harvey Norman", "Emmezeta"])).toBe(
      "Links, Harvey Norman i Emmezeta",
    );
    expect(formatList(["Links", "Emmezeta"])).toBe("Links i Emmezeta");
    expect(formatList(["Links"])).toBe("Links");
    expect(formatList([])).toBe("");
  });
});
