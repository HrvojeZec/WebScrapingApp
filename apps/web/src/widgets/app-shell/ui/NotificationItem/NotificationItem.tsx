import { VisuallyHidden } from "@mantine/core";
import type { NotificationDto } from "@storeseeker/shared";
import { Link } from "react-router";
import { notificationText } from "@/entities/notification/lib/notification-text";
import { ROUTES } from "@/shared/constants/routes";
import { formatDateTime, formatRelativeTime } from "@/shared/lib/format";
import { ProductImage } from "@/shared/ui/ProductImage/ProductImage";
import { NOTIFICATION_BELL_TEXT as TEXT } from "../../model/constants";
import classes from "./NotificationItem.module.scss";

type Props = {
  notification: NotificationDto;
  now: Date;
  /** Marks it read and closes the list; the link itself opens the product */
  onOpen: (id: string) => void;
};

/** One price drop: the whole row links to the product's page. */
export function NotificationItem({ notification, now, onOpen }: Props) {
  const { title, change, note } = notificationText(notification);
  const unread = !notification.read;

  return (
    <Link
      to={ROUTES.product(notification.product.id)}
      onClick={() => onOpen(notification.id)}
      className={classes.row}
      data-unread={unread || undefined}
    >
      <span className={classes.media}>
        <ProductImage src={notification.product.imageUrl} alt="" />
      </span>
      <span className={classes.body}>
        <span className={classes.title}>{title}</span>
        <span className={classes.change}>{change}</span>
        {note && <span className={classes.note}>{note}</span>}
        <time
          dateTime={notification.createdAt}
          title={formatDateTime(notification.createdAt)}
          className={classes.time}
        >
          {formatRelativeTime(notification.createdAt, now)}
        </time>
      </span>
      {unread && (
        <span className={classes.dot}>
          <VisuallyHidden>{TEXT.unread}</VisuallyHidden>
        </span>
      )}
    </Link>
  );
}
