export const CENTS_PER_EURO = 100;

export const TARGET_PRICE_TEXT = {
  label: "Ciljna cijena",
  description: "Oznaka se pojavi kad cijena padne do nje.",
  currency: "€",
  clear: "Makni ciljnu cijenu",
} as const;

/** Under `WISHLIST_WRITE_KEY`, so a refetch waits for the last write to the list. */
export const TARGET_PRICE_KEY = ["wishlist", "target"] as const;
