import type { ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import VendorClickSpark from "@/shared/vendor/react-bits/ClickSpark/ClickSpark";
import { COLORS } from "@/shared/theme/tokens";
import { secondsToMs } from "@/shared/lib/motion";
import { MOTION } from "@/shared/theme/motion";
import classes from "./ClickSpark.module.scss";

interface ClickSparkProps {
  children: ReactNode;
  /** No sparks, e.g. when the click takes something away */
  disabled?: boolean;
}

// A few short sparks that stay close to a small button
const SPARKS = { count: 8, size: 8, radius: 18 };
const SPARK_COLORS = [COLORS.ink, COLORS.tag];

/** Sparks fly from the point of a click or a key press; none with reduced motion. */
export function ClickSpark({ children, disabled = false }: ClickSparkProps) {
  const reduceMotion = useReducedMotion();

  // The vendor component draws a short still burst under reduced motion; here there is none
  if (reduceMotion) return <span className={classes.root}>{children}</span>;

  return (
    <VendorClickSpark
      className={classes.root}
      // Its inline style fills the parent; here it hugs the button
      style={{ width: "auto", height: "auto" }}
      sparkColor={SPARK_COLORS}
      sparkCount={SPARKS.count}
      sparkSize={SPARKS.size}
      sparkRadius={SPARKS.radius}
      duration={secondsToMs(MOTION.duration.slow)}
      disabled={disabled}
    >
      {children}
    </VendorClickSpark>
  );
}
