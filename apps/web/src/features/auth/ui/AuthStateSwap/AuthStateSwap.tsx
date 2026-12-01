import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MOTION } from "@/shared/theme/motion";

type Props = {
  /** Changes with the state, so the old content fades out before the new one fades in */
  stateKey: string;
  children: ReactNode;
};

/** Cross-fades content when its state changes (form, sent, invalid link). */
export function AuthStateSwap({ stateKey, children }: Props) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return children;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={stateKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: MOTION.duration.fast, ease: MOTION.ease }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
