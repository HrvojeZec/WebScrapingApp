// Every number and date the UI shows goes through these, in Croatian and in Zagreb time.
import { LIMITS } from "@storeseeker/shared";

const LOCALE = "hr-HR";
const CENTS_PER_EURO = 100;
const PERCENT = 100;

const priceFormat = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "EUR" });
const discountFormat = new Intl.NumberFormat(LOCALE, {
  style: "percent",
  // The value is never positive; "exceptZero" drops the sign of zero, so 0.4 % never reads "−0 %"
  signDisplay: "exceptZero",
  maximumFractionDigits: 0,
});
const priceChangeFormat = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "EUR",
  signDisplay: "exceptZero",
});
const percentChangeFormat = new Intl.NumberFormat(LOCALE, {
  style: "percent",
  signDisplay: "exceptZero",
  maximumFractionDigits: 1,
});
const countFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: LIMITS.limitTimeZone,
});
const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: LIMITS.limitTimeZone,
});

/** `103999` → `1.039,99 €` */
export function formatPrice(cents: number): string {
  return priceFormat.format(cents / CENTS_PER_EURO);
}

// ICU pads hr-HR days and months to two digits ("01. 07."), Croatian orthography writes "1. 7."
function zagrebDate(date: Date): string {
  const parts = dateFormat.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((candidate) => candidate.type === type)?.value);
  return `${part("day")}. ${part("month")}. ${part("year")}.`;
}

/** `2026-11-24T10:42:00Z` → `24. 11. 2026.` */
export function formatDate(value: string | Date): string {
  return zagrebDate(new Date(value));
}

/** `2026-11-24T10:42:00Z` → `24. 11. 2026. u 11:42` */
export function formatDateTime(value: string | Date): string {
  const date = new Date(value);
  return `${zagrebDate(date)} u ${timeFormat.format(date)}`;
}

/** A discount of `12` percent → `−12 %` */
export function formatDiscount(percent: number): string {
  return discountFormat.format(-Math.abs(percent) / PERCENT);
}

/** `-10100` → `−101,00 €`, `4000` → `+40,00 €`: how far a price moved */
export function formatPriceChange(cents: number): string {
  return priceChangeFormat.format(cents / CENTS_PER_EURO);
}

/** `-10.1` → `−10,1 %`, `5` → `+5 %` */
export function formatPercentChange(percent: number): string {
  return percentChangeFormat.format(percent / PERCENT);
}

/** `2026-11-25T16:40:00Z` → `17:40` */
export function formatTime(value: string | Date): string {
  return timeFormat.format(new Date(value));
}

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MS_PER_HOUR = MINUTES_PER_HOUR * MS_PER_MINUTE;
const MS_PER_DAY = HOURS_PER_DAY * MS_PER_HOUR;

/**
 * How long ago, as the bell says it: `upravo`, `prije 5 min`, `prije 2 h`, `jučer`, then the date.
 * "Jučer" is the Zagreb calendar day before `now`, so 40 hours back may already be a date.
 */
export function formatRelativeTime(value: string | Date, now: Date): string {
  const date = new Date(value);
  const elapsed = now.getTime() - date.getTime();
  // A clock a little ahead of the API's would otherwise give "prije −1 min"
  if (elapsed < MS_PER_MINUTE) return "upravo";
  if (elapsed < MS_PER_HOUR) return `prije ${Math.floor(elapsed / MS_PER_MINUTE)} min`;
  if (elapsed < MS_PER_DAY) return `prije ${Math.floor(elapsed / MS_PER_HOUR)} h`;
  const day = zagrebDate(date);
  return day === zagrebDate(new Date(now.getTime() - MS_PER_DAY)) ? "jučer" : day;
}

/**
 * A time with its Zagreb day: `danas u 11:50`, `jučer u 11:50`, then `24. 11. 2026. u 11:42`.
 * Shorter than `formatDateTime`, so the crawl times of three stores fit a phone.
 */
export function formatDayTime(value: string | Date, now: Date): string {
  const date = new Date(value);
  const day = zagrebDate(date);
  const time = timeFormat.format(date);
  if (day === zagrebDate(now)) return `danas u ${time}`;
  if (day === zagrebDate(new Date(now.getTime() - MS_PER_DAY))) return `jučer u ${time}`;
  return `${day} u ${time}`;
}

/** `["Links", "Harvey Norman", "Emmezeta"]` → `Links, Harvey Norman i Emmezeta` */
export function formatList(items: readonly string[]): string {
  const head = items.slice(0, -1);
  const last = items[items.length - 1];
  if (head.length === 0 || last === undefined) return items.join("");
  return `${head.join(", ")} i ${last}`;
}

/** `1021` → `1.021` */
export function formatCount(count: number): string {
  return countFormat.format(count);
}
