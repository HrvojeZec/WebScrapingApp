import type { RouteObject } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { AccountView } from "@/views/account/AccountView";
import { WishlistView } from "@/views/wishlist/WishlistView";
import { RequireUser } from "../RequireUser";

/** Pages only a signed-in account sees. */
export const privateRoutes: RouteObject[] = [
  {
    path: ROUTES.account,
    element: (
      <RequireUser>
        <AccountView />
      </RequireUser>
    ),
  },
  {
    path: ROUTES.wishlist,
    element: (
      <RequireUser>
        <WishlistView />
      </RequireUser>
    ),
  },
];
