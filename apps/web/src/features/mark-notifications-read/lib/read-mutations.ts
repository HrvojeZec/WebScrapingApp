import { notifications as notices } from "@mantine/notifications";
import type { NotificationsDto } from "@storeseeker/shared";
import type { QueryClient } from "@tanstack/react-query";
import {
  markAllNotificationsRead,
  markNotificationsRead,
} from "@/entities/notification/api/notifications.api";
import { notificationKeys } from "@/entities/notification/api/query-keys";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import {
  MARK_READ_NOTICES,
  NOTIFICATIONS_WRITE_KEY,
  NOTIFICATIONS_WRITE_SCOPE,
} from "../model/constants";
import { withAllRead, withRead } from "./read-cache";

const ONLY_THIS_ONE = 1;

type Snapshot = { previous: NotificationsDto | undefined };

/**
 * The cache changes at once; a failure puts back the list as it was before this write and says
 * why. Once the last queued write settles, the list is fetched again.
 */
function readMutation<T>(
  queryClient: QueryClient,
  write: (variables: T) => Promise<void>,
  change: (list: NotificationsDto, variables: T) => NotificationsDto,
  failed: string,
) {
  return {
    mutationKey: NOTIFICATIONS_WRITE_KEY,
    scope: NOTIFICATIONS_WRITE_SCOPE,
    mutationFn: write,
    onMutate: async (variables: T): Promise<Snapshot> => {
      // A poll landing now would bring the unread dot back
      await queryClient.cancelQueries({ queryKey: notificationKeys.list });
      const previous = queryClient.getQueryData<NotificationsDto>(notificationKeys.list);
      queryClient.setQueryData<NotificationsDto>(
        notificationKeys.list,
        (list) => list && change(list, variables),
      );
      return { previous };
    },
    onError: (error: Error, _variables: T, context: Snapshot | undefined) => {
      // Only into a list that is still cached: after sign-out it would come back without
      // USER_SCOPE and show this account's notifications to the next one
      const previous = context?.previous;
      if (previous) {
        queryClient.setQueryData<NotificationsDto>(notificationKeys.list, (list) =>
          list ? previous : undefined,
        );
      }
      notices.show({ title: failed, message: apiErrorMessage(error), color: "rise" });
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: NOTIFICATIONS_WRITE_KEY }) === ONLY_THIS_ONE) {
        void queryClient.invalidateQueries({ queryKey: notificationKeys.list });
      }
    },
  };
}

/** POST /api/notifications/read for one notification. */
export const markReadMutation = (queryClient: QueryClient) =>
  readMutation<string>(
    queryClient,
    (id) => markNotificationsRead({ ids: [id] }),
    (list, id) => withRead(list, new Set([id])),
    MARK_READ_NOTICES.failed,
  );

/** POST /api/notifications/read-all. */
export const markAllReadMutation = (queryClient: QueryClient) =>
  readMutation<void>(
    queryClient,
    () => markAllNotificationsRead(),
    (list) => withAllRead(list),
    MARK_READ_NOTICES.allFailed,
  );
