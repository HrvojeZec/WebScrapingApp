import { LIMITS } from "@storeseeker/shared";
import { formatCount } from "@/shared/lib/format";

/** Layering and timing of app-wide UI pieces. */
export const UI = {
  /** Above Mantine's header (100) and modals (200) */
  notificationsZIndex: 1000,
  notificationAutoCloseMs: 4000,
  /** Product cards per row from each Mantine breakpoint up: two fit on a 360 px phone */
  productGridColumns: { base: 2, sm: 3, md: 4 },
  /** The search results; from md up the filter panel takes a column's width */
  resultGridColumns: { base: 2, sm: 3, md: 3, lg: 4 },
} as const;

/** The product name, in the header, the footer and every document title. */
export const APP_NAME = "StoreSeeker";

/** What a field of whole euros says about a value it cannot take (filters, target prices). */
export const EUROS_INPUT_TEXT = {
  wholeEuros: "Upiši cijeli broj eura, bez centi.",
  tooHigh: `Najviše ${formatCount(LIMITS.priceFilterMaxEuros)} eura.`,
} as const;

/** hr-HR: a dot groups thousands, a comma starts the cents (which the fields do not take). */
export const EUROS_INPUT_FORMAT = {
  thousandSeparator: ".",
  decimalSeparator: ",",
} as const;
