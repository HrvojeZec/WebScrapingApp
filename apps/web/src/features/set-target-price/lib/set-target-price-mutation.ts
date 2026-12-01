import type { WishlistDto, WishlistItemDto } from "@storeseeker/shared";
import type { QueryClient } from "@tanstack/react-query";
import { wishlistKeys } from "@/entities/wishlist/api/query-keys";
import { saveWishlistItem } from "@/entities/wishlist/api/wishlist.api";
import { replaceItem } from "@/entities/wishlist/lib/wishlist-cache";
import { refetchAfterLastWrite } from "@/entities/wishlist/lib/wishlist-writes";
import { WISHLIST_WRITE_SCOPE } from "@/entities/wishlist/model/constants";
import { TARGET_PRICE_KEY } from "../model/constants";

export type SetTargetPrice = { productId: string; targetPriceCents: number | null };

/** PUT /api/wishlist/:productId with the target price; null takes it away. */
export function setTargetPriceMutation(queryClient: QueryClient) {
  return {
    mutationKey: TARGET_PRICE_KEY,
    scope: WISHLIST_WRITE_SCOPE,
    mutationFn: ({ productId, targetPriceCents }: SetTargetPrice) =>
      saveWishlistItem(productId, { targetPriceCents }),
    onSuccess: (item: WishlistItemDto) =>
      queryClient.setQueryData<WishlistDto>(
        wishlistKeys.list,
        (list) => list && replaceItem(list, item),
      ),
    onSettled: () => refetchAfterLastWrite(queryClient),
  };
}
