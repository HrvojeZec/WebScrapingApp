import { useEffect, useId, useRef, useState } from "react";
import { ActionIcon, Button, Popover, Skeleton, Text } from "@mantine/core";
import { IconBell } from "@tabler/icons-react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useNotifications } from "@/entities/notification/hooks/useNotifications";
import { badgeText } from "@/entities/notification/lib/notification-text";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { useMarkAllRead } from "@/features/mark-notifications-read/hooks/useMarkAllRead";
import { useMarkRead } from "@/features/mark-notifications-read/hooks/useMarkRead";
import { WEB_LIMITS } from "@/shared/constants/limits";
import { MOTION } from "@/shared/theme/motion";
import {
  BELL_POPOVER_EDGE_PX,
  BELL_SKELETON_ROWS,
  NOTIFICATION_BELL_TEXT as TEXT,
} from "../../model/constants";
import { NotificationItem } from "../NotificationItem/NotificationItem";
import classes from "./NotificationBell.module.scss";

const POP = { duration: MOTION.duration.base, ease: MOTION.ease };
const hidden = { opacity: 0, y: -MOTION.pageOffset };
const shown = { opacity: 1, y: 0 };

/** The header's bell with the unread count; only an account has one. */
export function NotificationBell() {
  const { user } = useCurrentUser();
  const { data, error } = useNotifications();
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();
  const [opened, setOpened] = useState(false);
  const reduced = useReducedMotion();
  const [badge, animate] = useAnimate<HTMLSpanElement>();
  const titleId = useId();

  const unread = data?.unreadCount ?? 0;
  const lastUnread = useRef(unread);
  useEffect(() => {
    if (unread > lastUnread.current && !reduced && badge.current) {
      void animate(badge.current, { scale: [MOTION.badgePop, 1] }, POP);
    }
    lastUnread.current = unread;
  }, [unread, reduced, animate, badge]);

  // A guest has no bell; while the session loads `user` is null as well
  if (!user) return null;

  const close = () => setOpened(false);
  const open = (id: string) => {
    markRead(id);
    close();
  };
  const now = new Date();
  const count = badgeText(unread, WEB_LIMITS.unreadBadgeMax);

  let content;
  if (error && !data) {
    content = <Text className={classes.message}>{TEXT.failed}</Text>;
  } else if (!data) {
    content = (
      <div className={classes.list} aria-busy aria-label={TEXT.loading}>
        {Array.from({ length: BELL_SKELETON_ROWS }, (_, index) => (
          <Skeleton key={index} className={classes.skeleton} />
        ))}
      </div>
    );
  } else if (data.items.length === 0) {
    content = <Text className={classes.message}>{TEXT.empty}</Text>;
  } else {
    content = (
      <ul className={classes.list}>
        {data.items.map((notification, index) => (
          <motion.li
            key={notification.id}
            initial={reduced ? false : hidden}
            animate={shown}
            transition={{ ...POP, delay: index * MOTION.stagger }}
          >
            <NotificationItem notification={notification} now={now} onOpen={open} />
          </motion.li>
        ))}
      </ul>
    );
  }

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="bottom-end"
      shadow="md"
      trapFocus
      returnFocus
      middlewares={{ flip: true, shift: { padding: BELL_POPOVER_EDGE_PX } }}
    >
      <Popover.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          size="lg"
          onClick={() => setOpened((value) => !value)}
          aria-label={TEXT.label(unread)}
          className={classes.bell}
        >
          <IconBell aria-hidden className={classes.icon} />
          {count && (
            <motion.span ref={badge} className={classes.badge} aria-hidden>
              {count}
            </motion.span>
          )}
        </ActionIcon>
      </Popover.Target>
      <Popover.Dropdown className={classes.dropdown} aria-labelledby={titleId}>
        <div className={classes.header}>
          {/* The focus trap starts here: on the first row, the Enter that opened the list would
              follow its link */}
          <h2 id={titleId} className={classes.title} tabIndex={-1} data-autofocus>
            {TEXT.title}
          </h2>
          {unread > 0 && (
            <Button variant="subtle" size="compact-sm" onClick={markAllRead}>
              {TEXT.markAll}
            </Button>
          )}
        </div>
        {content}
      </Popover.Dropdown>
    </Popover>
  );
}
