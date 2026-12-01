import { useMemo } from "react";
import { useWishlist } from "./useWishlist";

const NONE: ReadonlySet<string> = new Set();

/** Ids of the products on the account's wishlist; empty for a guest. */
export function useWishlistIds(): ReadonlySet<string> {
  const { wishlist } = useWishlist();
  return useMemo(
    () => (wishlist ? new Set(wishlist.items.map((item) => item.product.id)) : NONE),
    [wishlist],
  );
}
