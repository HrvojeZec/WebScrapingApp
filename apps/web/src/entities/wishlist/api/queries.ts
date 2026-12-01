import { queryOptions } from "@tanstack/react-query";
import { USER_SCOPE } from "@/shared/api/user-queries";
import { fetchWishlist } from "./wishlist.api";
import { wishlistKeys } from "./query-keys";

// At most 20 items, so one query serves every heart on the page and the header's count
export const wishlistQuery = () =>
  queryOptions({
    queryKey: wishlistKeys.list,
    queryFn: fetchWishlist,
    meta: USER_SCOPE,
  });
