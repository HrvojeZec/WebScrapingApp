import type { NotificationsDto } from "@storeseeker/shared";
import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { notificationsQuery } from "../api/queries";

type Notifications = {
  /** Undefined for a guest and while it loads */
  data: NotificationsDto | undefined;
  isPending: boolean;
  error: Error | null;
};

/** The signed-in account's notifications; a guest has none, so nothing is fetched or polled. */
export function useNotifications(): Notifications {
  const { user, isPending: sessionPending } = useCurrentUser();
  const signedIn = user !== null;
  const query = useQuery({ ...notificationsQuery(), enabled: signedIn });
  return {
    data: signedIn ? query.data : undefined,
    isPending: sessionPending || (signedIn && query.isPending),
    error: signedIn ? query.error : null,
  };
}
