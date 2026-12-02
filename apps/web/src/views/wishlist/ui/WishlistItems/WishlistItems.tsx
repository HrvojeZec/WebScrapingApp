import { useRef } from "react";
import type { WishlistItemDto } from "@storeseeker/shared";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MOTION } from "@/shared/theme/motion";
import { WishlistRow } from "../WishlistRow/WishlistRow";
import classes from "./WishlistItems.module.scss";

const transition = { duration: MOTION.duration.slow, ease: MOTION.ease };
const gone = { opacity: 0, scale: MOTION.cardScale };
const shown = { opacity: 1, scale: 1 };

type Props = {
  items: WishlistItemDto[];
  onRemove: (item: WishlistItemDto) => void;
  /** Where the focus goes when the last row is removed */
  focusFallback: () => void;
};

/** Saved products, newest first; a removed row fades out and the rows below glide up. */
export function WishlistItems({ items, onRemove, focusFallback }: Props) {
  // MotionConfig turns off layout and transforms with reduced motion, but not opacity
  const reduced = useReducedMotion();
  const list = useRef<HTMLUListElement>(null);

  // The pressed "Makni" goes with its row, so the focus moves to the row that takes its place,
  // the one above for the last row, or out of the list when no row is left
  const remove = (index: number) => {
    const removed = items[index];
    if (!removed) return;
    const neighbour = items[index + 1] ?? items[index - 1];
    const target = neighbour
      ? list.current?.querySelector<HTMLElement>(
          `[data-product-id="${CSS.escape(neighbour.product.id)}"]`,
        )
      : null;
    if (target) target.focus();
    else focusFallback();
    onRemove(removed);
  };

  return (
    <ul className={classes.list} ref={list}>
      {/* popLayout takes a removed row out of the list at once, so the rows below glide up */}
      <AnimatePresence mode="popLayout" initial={false}>
        {items.map((item, index) => (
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
