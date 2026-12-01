import type { WishlistDto } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { wishlistKeys } from "@/entities/wishlist/api/query-keys";
import { saveWishlistItem } from "@/entities/wishlist/api/wishlist.api";
import { withItem } from "@/entities/wishlist/lib/wishlist-cache";

export type SetTargetPrice = { productId: string; targetPriceCents: number | null };

/** PUT /api/wishlist/:productId with the target price; null takes it away. */
export function useSetTargetPrice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, targetPriceCents }: SetTargetPrice) =>
      saveWishlistItem(productId, { targetPriceCents }),
    onSuccess: (item) =>
      queryClient.setQueryData<WishlistDto>(
        wishlistKeys.list,
        (list) => list && withItem(list, item),
      ),
  });
}
