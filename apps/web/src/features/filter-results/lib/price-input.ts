import { productsQuerySchema } from "@storeseeker/shared";

/** The API's own check, so the panel and the URL say the same sentence. */
export function priceRangeError(min: number | undefined, max: number | undefined) {
  const result = productsQuerySchema.safeParse({ min, max });
  return result.success ? undefined : result.error.issues[0]?.message;
}

/** What a price field holds while typing: a number, or the text NumberInput cannot read yet. */
export type PriceDraft = string | number;

export type PriceDrafts = {
  min: PriceDraft;
  max: PriceDraft;
  /** The URL's range the drafts last followed */
  shown: { min: number | undefined; max: number | undefined };
};

/**
 * The fields after the URL's range changed (back button, clear, a bound applied on blur). Only the
 * bound that changed is taken, so the other field keeps what is being typed into it.
 */
export function followUrl(
  drafts: PriceDrafts,
  min: number | undefined,
  max: number | undefined,
): PriceDrafts {
  if (drafts.shown.min === min && drafts.shown.max === max) return drafts;
  return {
    min: drafts.shown.min === min ? drafts.min : (min ?? ""),
    max: drafts.shown.max === max ? drafts.max : (max ?? ""),
    shown: { min, max },
  };
}
