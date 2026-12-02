import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LinkJobDto, PendingLinksDto, WishlistDto } from "@storeseeker/shared";
import { wishlistKeys } from "@/entities/wishlist/api/query-keys";
import { addProductLink } from "@/entities/wishlist/api/wishlist.api";
import { withItem } from "@/entities/wishlist/lib/wishlist-cache";
import { refetchAfterLastWrite } from "@/entities/wishlist/lib/wishlist-writes";
import { WISHLIST_WRITE_SCOPE } from "@/entities/wishlist/model/constants";
import { ADD_PRODUCT_LINK_KEY } from "../model/constants";

/** The same link pasted again comes back as the job it already has, so it is not listed twice. */
function withJob(pending: PendingLinksDto, job: LinkJobDto): PendingLinksDto {
  return { jobs: [job, ...pending.jobs.filter((entry) => entry.id !== job.id)] };
}

/**
 * "Prati": a known product lands on the list at once; a new one becomes a pending row that the
 * pending links query follows until the worker has read it.
 */
export function useAddProductLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ADD_PRODUCT_LINK_KEY,
    // In the hearts' queue, so a list refetch never lands between two writes
    scope: WISHLIST_WRITE_SCOPE,
    mutationFn: addProductLink,
    onSuccess: (response) => {
      if ("item" in response) {
        queryClient.setQueryData<WishlistDto>(
          wishlistKeys.list,
          (list) => list && withItem(list, response.item),
        );
      } else {
        queryClient.setQueryData<PendingLinksDto>(wishlistKeys.pendingLinks, (pending) =>
          withJob(pending ?? { jobs: [] }, response.job),
        );
      }
      // A retried link replaces its failed row on the server
      void queryClient.invalidateQueries({ queryKey: wishlistKeys.pendingLinks });
    },
    onSettled: () => refetchAfterLastWrite(queryClient),
  });
}
