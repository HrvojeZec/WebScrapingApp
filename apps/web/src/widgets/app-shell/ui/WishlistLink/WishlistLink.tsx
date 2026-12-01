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
      aria-label={
        count === undefined ? WISHLIST_LINK_TEXT.label : WISHLIST_LINK_TEXT.withCount(count)
      }
    >
      <span className={classes.label}>{WISHLIST_LINK_TEXT.label}</span>
      {count !== undefined && (
        <span className={classes.count} aria-hidden>
          {count}
        </span>
      )}
    </Button>
  );
}
