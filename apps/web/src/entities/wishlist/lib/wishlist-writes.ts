import type { QueryClient } from "@tanstack/react-query";
import { wishlistKeys } from "../api/query-keys";
import { WISHLIST_WRITE_KEY } from "../model/constants";

const ONLY_THIS_ONE = 1;

/**
 * Refetches the list once the last queued write has settled; a refetch between two writes would
 * show the list without the later one.
 */
export function refetchAfterLastWrite(queryClient: QueryClient): void {
  if (queryClient.isMutating({ mutationKey: WISHLIST_WRITE_KEY }) === ONLY_THIS_ONE) {
    void queryClient.invalidateQueries({ queryKey: wishlistKeys.list });
  }
}

/**
 * Reads the list again for a change made elsewhere (a link the worker turned into an item), unless
 * a write is on its way: the last write refetches once it settles, and a refetch now would show
 * the list without it.
 */
export function refetchUnlessWriting(queryClient: QueryClient): void {
  if (queryClient.isMutating({ mutationKey: WISHLIST_WRITE_KEY }) === 0) {
    void queryClient.invalidateQueries({ queryKey: wishlistKeys.list });
  }
}
