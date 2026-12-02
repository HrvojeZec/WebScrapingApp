import { LIMITS } from "@storeseeker/shared";
import { queryOptions } from "@tanstack/react-query";
import { USER_SCOPE } from "@/shared/api/user-queries";
import { isLinkActive } from "../lib/pending-links";
import { fetchPendingLinks, fetchWishlist } from "./wishlist.api";
import { wishlistKeys } from "./query-keys";

// At most 20 items, so one query serves every heart on the page and the header's count
export const wishlistQuery = () =>
  queryOptions({
    queryKey: wishlistKeys.list,
    queryFn: fetchWishlist,
    meta: USER_SCOPE,
  });

// Polls while the worker still has a link to read; failed ones only wait to be dismissed
export const pendingLinksQuery = () =>
  queryOptions({
    queryKey: wishlistKeys.pendingLinks,
    queryFn: fetchPendingLinks,
    meta: USER_SCOPE,
    refetchInterval: ({ state }) =>
      state.data?.jobs.some(isLinkActive) ? LIMITS.scrapePollIntervalMs : false,
  });
