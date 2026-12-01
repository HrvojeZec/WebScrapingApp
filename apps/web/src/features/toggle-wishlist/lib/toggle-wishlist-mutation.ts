import { notifications } from "@mantine/notifications";
import type { ProductDto, WishlistDto, WishlistItemDto } from "@storeseeker/shared";
import type { QueryClient } from "@tanstack/react-query";
import { wishlistKeys } from "@/entities/wishlist/api/query-keys";
import { removeWishlistItem, saveWishlistItem } from "@/entities/wishlist/api/wishlist.api";
import {
  newItem,
  replaceItem,
  withItem,
  withoutItem,
} from "@/entities/wishlist/lib/wishlist-cache";
import { refetchAfterLastWrite } from "@/entities/wishlist/lib/wishlist-writes";
import { WISHLIST_WRITE_SCOPE } from "@/entities/wishlist/model/constants";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { TOGGLE_WISHLIST_KEY, WISHLIST_NOTICES } from "../model/constants";

export type ToggleWishlist = { product: ProductDto; add: boolean };

/**
 * PUT or DELETE /api/wishlist/:productId. The heart changes at once; a failure puts this product
 * back as it was and says why (a full list is the API's 409 sentence).
 */
export function toggleWishlistMutation(queryClient: QueryClient) {
  const update = (change: (list: WishlistDto) => WishlistDto) =>
    queryClient.setQueryData<WishlistDto>(wishlistKeys.list, (list) => list && change(list));

  return {
    mutationKey: TOGGLE_WISHLIST_KEY,
    scope: WISHLIST_WRITE_SCOPE,
    mutationFn: async ({ product, add }: ToggleWishlist): Promise<WishlistItemDto | null> => {
      if (add) return saveWishlistItem(product.id);
      await removeWishlistItem(product.id);
      return null;
    },
    onMutate: async ({ product, add }: ToggleWishlist) => {
      // A refetch landing now would bring the heart back to how it was before the click
      await queryClient.cancelQueries({ queryKey: wishlistKeys.list });
      const previous = queryClient
        .getQueryData<WishlistDto>(wishlistKeys.list)
        ?.items.find((item) => item.product.id === product.id);
      update((list) =>
        add ? withItem(list, newItem(product, new Date())) : withoutItem(list, product.id),
      );
      return { previous };
    },
    onSuccess: (item: WishlistItemDto | null) => {
      // A later click may have taken it off again meanwhile
      if (item) update((list) => replaceItem(list, item));
    },
    // Only this product goes back, so a quicker click on another heart keeps its change
    onError: (
      error: Error,
      { product, add }: ToggleWishlist,
      context: { previous: WishlistItemDto | undefined } | undefined,
    ) => {
      update((list) => {
        if (add) return withoutItem(list, product.id);
        return context?.previous ? withItem(list, context.previous) : list;
      });
      notifications.show({
        title: add ? WISHLIST_NOTICES.addFailed : WISHLIST_NOTICES.removeFailed,
        message: apiErrorMessage(error),
        color: "rise",
      });
    },
    onSettled: () => refetchAfterLastWrite(queryClient),
  };
}
