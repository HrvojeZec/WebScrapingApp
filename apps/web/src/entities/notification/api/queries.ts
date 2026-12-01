import { queryOptions } from "@tanstack/react-query";
import { USER_SCOPE } from "@/shared/api/user-queries";
import { WEB_LIMITS } from "@/shared/constants/limits";
import { fetchNotifications } from "./notifications.api";
import { notificationKeys } from "./query-keys";

// Notifications appear after the twice-daily wishlist check, so a slow poll and a refetch when
// the tab comes back are enough
export const notificationsQuery = () =>
  queryOptions({
    queryKey: notificationKeys.list,
    queryFn: fetchNotifications,
    meta: USER_SCOPE,
    refetchInterval: WEB_LIMITS.notificationsPollMs,
    refetchOnWindowFocus: true,
  });
