import { useRef } from "react";
import { Container, Skeleton, Text, Title, VisuallyHidden } from "@mantine/core";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useWishlist } from "@/entities/wishlist/hooks/useWishlist";
import { useToggleWishlist } from "@/features/toggle-wishlist/hooks/useToggleWishlist";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { MOTION } from "@/shared/theme/motion";
import { ErrorState } from "@/shared/ui/ErrorState/ErrorState";
import { SKELETON_ROWS, WISHLIST_TEXT as TEXT } from "./model/constants";
import { EmptyWishlist } from "./ui/EmptyWishlist/EmptyWishlist";
import { WishlistRow } from "./ui/WishlistRow/WishlistRow";
import classes from "./WishlistView.module.scss";

const transition = { duration: MOTION.duration.slow, ease: MOTION.ease };
const gone = { opacity: 0, scale: MOTION.cardScale };
const shown = { opacity: 1, scale: 1 };

/** The account's saved products, newest first, with their target prices. */
export function WishlistView() {
  useDocumentTitle(TEXT.documentTitle);
  const { wishlist, error, refetch } = useWishlist();
  const toggle = useToggleWishlist();
  // MotionConfig turns off layout and transforms with reduced motion, but not opacity
  const reduced = useReducedMotion();
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // The pressed "Makni" goes with its row, so the focus moves to the row that takes its place,
  // the one above for the last row, or the heading when no row is left
  const remove = (index: number) => {
    if (!wishlist) return;
    const removed = wishlist.items[index];
    if (!removed) return;
    const neighbour = wishlist.items[index + 1] ?? wishlist.items[index - 1];
    const target = neighbour
      ? list.current?.querySelector<HTMLElement>(
          `[data-product-id="${CSS.escape(neighbour.product.id)}"]`,
        )
      : heading.current;
    target?.focus();
    toggle.mutate({ product: removed.product, add: false });
  };

  let content;
  if (error) {
    content = <ErrorState error={error} onRetry={refetch} />;
  } else if (!wishlist) {
    content = (
      <div className={classes.list} aria-busy>
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <Skeleton key={index} className={classes.skeleton} />
        ))}
      </div>
    );
  } else if (wishlist.items.length === 0) {
    content = <EmptyWishlist />;
  } else {
    content = (
      <ul className={classes.list} ref={list}>
        {/* popLayout takes a removed row out of the list at once, so the rows below glide up */}
        <AnimatePresence mode="popLayout" initial={false}>
          {wishlist.items.map((item, index) => (
            <motion.li
              key={item.product.id}
              layout="position"
              initial={reduced ? false : gone}
              animate={shown}
              exit={reduced ? undefined : gone}
              transition={transition}
              className={classes.item}
            >
              <WishlistRow item={item} onRemove={() => remove(index)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    );
  }

  const full = wishlist !== undefined && wishlist.items.length >= wishlist.max;

  return (
    <Container className={classes.page}>
      <header className={classes.header}>
        <div className={classes.heading}>
          <Title order={1} className={classes.title} ref={heading} tabIndex={-1}>
            {TEXT.title}
          </Title>
          {wishlist && (
            <Text className={classes.counter}>
              <VisuallyHidden>{TEXT.counter}: </VisuallyHidden>
              {wishlist.items.length} / {wishlist.max}
            </Text>
          )}
        </div>
        <Text className={classes.lead}>{TEXT.lead}</Text>
        {full && <Text className={classes.full}>{TEXT.full}</Text>}
      </header>
      {content}
    </Container>
  );
}
