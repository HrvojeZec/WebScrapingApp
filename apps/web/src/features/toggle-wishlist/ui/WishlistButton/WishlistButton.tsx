import { ActionIcon } from "@mantine/core";
import { IconHeart, IconHeartFilled } from "@tabler/icons-react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useLocation, useNavigate } from "react-router";
import type { ProductDto } from "@storeseeker/shared";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { useWishlistIds } from "@/entities/wishlist/hooks/useWishlistIds";
import { ROUTES } from "@/shared/constants/routes";
import { MOTION } from "@/shared/theme/motion";
import { ClickSpark } from "@/shared/ui/motion/ClickSpark/ClickSpark";
import { useToggleWishlist } from "../../hooks/useToggleWishlist";
import { WISHLIST_BUTTON_TEXT } from "../../model/constants";
import classes from "./WishlistButton.module.scss";

type Props = {
  product: ProductDto;
  /** Over the corner of a card's image, or beside the store button on the product page */
  size?: "card" | "page";
};

const POP = { duration: MOTION.duration.base, ease: MOTION.ease };

/** The heart: adds the product to the wishlist or takes it off; a guest goes to sign-in first. */
export function WishlistButton({ product, size = "card" }: Props) {
  const { user, isPending } = useCurrentUser();
  const saved = useWishlistIds().has(product.id);
  const toggle = useToggleWishlist();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const reduceMotion = useReducedMotion();
  const [heart, animate] = useAnimate<HTMLSpanElement>();

  const onClick = () => {
    if (!user) {
      void navigate(ROUTES.loginWith(`${pathname}${search}${hash}`));
      return;
    }
    if (!saved && !reduceMotion && heart.current) {
      void animate(heart.current, { scale: [MOTION.heartPop, 1] }, POP);
    }
    toggle.mutate({ product, add: !saved });
  };

  const Icon = saved ? IconHeartFilled : IconHeart;

  return (
    // Sparks only when the click adds the product
    <ClickSpark disabled={!user || saved}>
      <ActionIcon
        variant="default"
        radius="xl"
        size={size === "card" ? "lg" : "xl"}
        onClick={onClick}
        // Until the session is known, a click could not tell an account from a guest
        disabled={isPending}
        aria-pressed={saved}
        aria-label={saved ? WISHLIST_BUTTON_TEXT.remove : WISHLIST_BUTTON_TEXT.add}
        className={`${classes.button} ${classes[size]}`}
        data-saved={saved || undefined}
      >
        <motion.span ref={heart} className={classes.heart}>
          <Icon aria-hidden className={classes.icon} />
        </motion.span>
      </ActionIcon>
    </ClickSpark>
  );
}
