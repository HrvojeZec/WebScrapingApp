import type { ReactNode } from "react";
import { Text, Title } from "@mantine/core";
import { motion, useReducedMotion } from "motion/react";
import { MOTION } from "@/shared/theme/motion";
import classes from "./AuthCard.module.scss";

type Props = {
  title: string;
  lead: string;
  /** The line under the form that leads to the other auth page */
  footer: ReactNode;
  children: ReactNode;
};

/** The card around the sign-in and registration forms; it rises in as the page opens. */
export function AuthCard({ title, lead, footer, children }: Props) {
  const reduceMotion = useReducedMotion();
  const body = (
    <>
      <header className={classes.header}>
        <Title order={1} className={classes.title}>
          {title}
        </Title>
        <Text className={classes.lead}>{lead}</Text>
      </header>
      {children}
      <div className={classes.footer}>{footer}</div>
    </>
  );

  // MotionConfig still fades opacity under reduced motion, so the card renders without motion
  if (reduceMotion) return <section className={classes.card}>{body}</section>;

  return (
    <motion.section
      className={classes.card}
      initial={{ opacity: 0, y: MOTION.pageOffset }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION.duration.slow, ease: MOTION.ease }}
    >
      {body}
    </motion.section>
  );
}
