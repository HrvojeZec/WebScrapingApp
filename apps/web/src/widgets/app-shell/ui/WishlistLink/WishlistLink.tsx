import { Button } from "@mantine/core";
import { IconHeart } from "@tabler/icons-react";
import { Link } from "react-router";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { useWishlist } from "@/entities/wishlist/hooks/useWishlist";
import { ROUTES } from "@/shared/constants/routes";
import { WISHLIST_LINK_TEXT } from "../../model/constants";
import classes from "./WishlistLink.module.scss";

/** "Lista želja" with the number of saved products; a guest is sent to sign-in first. */
export function WishlistLink() {
  const { user, isPending } = useCurrentUser();
  const { wishlist } = useWishlist();

  // Nothing until the session is known, like the account corner beside it
  if (isPending) return null;

  const count = wishlist?.items.length;
  return (
    <Button
      component={Link}
      to={user ? ROUTES.wishlist : ROUTES.loginWith(ROUTES.wishlist)}
      variant="subtle"
      color="gray"
      leftSection={<IconHeart aria-hidden className={classes.icon} />}
      className={classes.link}
    >
      {/* The name is the text itself: an aria-label would differ from what is shown (WCAG 2.5.3) */}
      <span className={classes.label}>{WISHLIST_LINK_TEXT.label}</span>
      {count !== undefined && (
        <>
          <span className={classes.visuallyHidden}>{WISHLIST_LINK_TEXT.countPrefix} </span>
          <span className={classes.count}>{count}</span>
        </>
      )}
    </Button>
  );
}
