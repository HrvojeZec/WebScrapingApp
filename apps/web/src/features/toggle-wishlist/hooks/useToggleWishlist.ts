import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toggleWishlistMutation } from "../lib/toggle-wishlist-mutation";

/** Adds a product to the wishlist or takes it off; see `toggleWishlistMutation`. */
export function useToggleWishlist() {
  return useMutation(toggleWishlistMutation(useQueryClient()));
}
