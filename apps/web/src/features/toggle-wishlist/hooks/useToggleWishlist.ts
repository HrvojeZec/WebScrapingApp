import { notifications } from "@mantine/notifications";
import type { ProductDto, WishlistDto, WishlistItemDto } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { wishlistKeys } from "@/entities/wishlist/api/query-keys";
import { removeWishlistItem, saveWishlistItem } from "@/entities/wishlist/api/wishlist.api";
import { newItem, withItem, withoutItem } from "@/entities/wishlist/lib/wishlist-cache";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { TOGGLE_WISHLIST_KEY, WISHLIST_NOTICES } from "../model/constants";

export type ToggleWishlist = { product: ProductDto; add: boolean };

const ONLY_THIS_ONE = 1;

/**
 * PUT or DELETE /api/wishlist/:productId. The heart changes at once; a failure puts this product
 * back as it was and says why (a full list is the API's 409 sentence).
 */
export function useToggleWishlist() {
  const queryClient = useQueryClient();
  const update = (change: (list: WishlistDto) => WishlistDto) =>
    queryClient.setQueryData<WishlistDto>(wishlistKeys.list, (list) => list && change(list));

  return useMutation({
    mutationKey: TOGGLE_WISHLIST_KEY,
    mutationFn: async ({ product, add }: ToggleWishlist): Promise<WishlistItemDto | null> => {
      if (add) return saveWishlistItem(product.id);
      await removeWishlistItem(product.id);
      return null;
    },
    onMutate: async ({ product, add }) => {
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
    onSuccess: (item) => {
      if (item) update((list) => withItem(list, item));
    },
    // Only this product goes back, so a quicker click on another heart keeps its change
    onError: (error, { product, add }, context) => {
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
    onSettled: async () => {
      // Each click refetching would show the list between two clicks still on their way
      if (queryClient.isMutating({ mutationKey: TOGGLE_WISHLIST_KEY }) === ONLY_THIS_ONE) {
        await queryClient.invalidateQueries({ queryKey: wishlistKeys.list });
      }
    },
  });
}
