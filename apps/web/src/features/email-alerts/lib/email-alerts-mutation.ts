import { notifications as notices } from "@mantine/notifications";
import type { UserDto } from "@storeseeker/shared";
import type { QueryClient } from "@tanstack/react-query";
import { updatePreferences } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { EMAIL_ALERTS_NOTICES, EMAIL_ALERTS_WRITE_KEY } from "../model/constants";

type Snapshot = { previous: UserDto | null | undefined };

// After sign-out the session is null; nothing a late answer brings may sign that account back in
const sameAccount = (current: UserDto | null | undefined, id: string) =>
  current != null && current.id === id;

/**
 * PATCH /api/auth/preferences: the switch moves at once, the API's answer replaces the account,
 * and a failure moves it back and says why.
 */
export const emailAlertsMutation = (queryClient: QueryClient) => ({
  mutationKey: EMAIL_ALERTS_WRITE_KEY,
  mutationFn: (emailAlerts: boolean) => updatePreferences({ emailAlerts }),
  onMutate: async (emailAlerts: boolean): Promise<Snapshot> => {
    await queryClient.cancelQueries({ queryKey: userKeys.session });
    const previous = queryClient.getQueryData<UserDto | null>(userKeys.session);
    queryClient.setQueryData<UserDto | null>(
      userKeys.session,
      (user) => user && { ...user, emailAlerts },
    );
    return { previous };
  },
  onSuccess: (user: UserDto) => {
    queryClient.setQueryData<UserDto | null>(userKeys.session, (current) =>
      sameAccount(current, user.id) ? user : current,
    );
  },
  onError: (error: Error, _emailAlerts: boolean, context: Snapshot | undefined) => {
    const previous = context?.previous;
    if (previous) {
      queryClient.setQueryData<UserDto | null>(userKeys.session, (current) =>
        current && sameAccount(current, previous.id)
          ? { ...current, emailAlerts: previous.emailAlerts }
          : current,
      );
    }
    notices.show({
      title: EMAIL_ALERTS_NOTICES.failed,
      message: apiErrorMessage(error),
      color: "rise",
    });
  },
});

/**
 * Sends a change only when none is pending. Each write's snapshot is then the saved value, not the
 * previous click's optimistic one, so a failure never leaves the switch showing what the server
 * does not hold. The switch is controlled, so an ignored click does not move it.
 */
export const setEmailAlertsUnlessSaving =
  (queryClient: QueryClient, mutate: (emailAlerts: boolean) => void) =>
  (emailAlerts: boolean): void => {
    if (queryClient.isMutating({ mutationKey: EMAIL_ALERTS_WRITE_KEY }) > 0) return;
    mutate(emailAlerts);
  };
