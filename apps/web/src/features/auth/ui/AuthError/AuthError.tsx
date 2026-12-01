import { Alert } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MOTION } from "@/shared/theme/motion";
import classes from "./AuthError.module.scss";

/** The API's answer to a failed sign-in or registration, above the submit button. */
export function AuthError({ message }: { message: string | null }) {
  const reduceMotion = useReducedMotion();
  const alert = message && (
    <Alert
      role="alert"
      color="rise"
      variant="light"
      icon={<IconAlertCircle aria-hidden />}
      className={classes.alert}
    >
      {message}
    </Alert>
  );

  if (reduceMotion) return alert || null;

  return (
    <AnimatePresence initial={false}>
      {alert && (
        <motion.div
          key="error"
          initial={{ opacity: 0, y: -MOTION.pageOffset }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: MOTION.duration.fast, ease: MOTION.ease }}
        >
          {alert}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
