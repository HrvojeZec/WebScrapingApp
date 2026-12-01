import type { WishlistDto } from "@storeseeker/shared";
import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { wishlistQuery } from "../api/queries";

type Wishlist = {
  /** Undefined for a guest and while it loads */
  wishlist: WishlistDto | undefined;
  isPending: boolean;
  error: Error | null;
  refetch: () => void;
};

/** The signed-in account's wishlist; a guest has none, so nothing is fetched. */
export function useWishlist(): Wishlist {
  const { user, isPending: sessionPending } = useCurrentUser();
  const signedIn = user !== null;
  const query = useQuery({ ...wishlistQuery(), enabled: signedIn });
  return {
    // A session that ended in another tab leaves the old list in the cache until sign-out
    wishlist: signedIn ? query.data : undefined,
    isPending: sessionPending || (signedIn && query.isPending),
    error: signedIn ? query.error : null,
    refetch: () => void query.refetch(),
  };
}
