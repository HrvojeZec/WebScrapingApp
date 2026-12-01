import type { NotificationsDto } from "@storeseeker/shared";

/**
 * The list with these notifications read. The count drops by the listed unread ones it marked,
 * so unread notifications beyond the listed newest still count.
 */
export function withRead(list: NotificationsDto, ids: ReadonlySet<string>): NotificationsDto {
  let marked = 0;
  const items = list.items.map((item) => {
    if (item.read || !ids.has(item.id)) return item;
    marked += 1;
    return { ...item, read: true };
  });
  return { items, unreadCount: Math.max(0, list.unreadCount - marked) };
}

/** The list with every notification read, as the API marks them all. */
export function withAllRead(list: NotificationsDto): NotificationsDto {
  return { items: list.items.map((item) => ({ ...item, read: true })), unreadCount: 0 };
}
