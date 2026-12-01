export const PERCENT = 100;
/** One decimal place */
export const PERCENT_DECIMALS_FACTOR = 10;

/** Every write to the wishlist (hearts and target prices) starts with this mutation key. */
export const WISHLIST_WRITE_KEY = ["wishlist"] as const;

/**
 * One queue for every write: a target saved on the way to "Makni" must reach the API before the
 * removal, or its PUT would put the product back. The cache still changes at once.
 */
export const WISHLIST_WRITE_SCOPE = { id: "wishlist" } as const;
