import { notifications as notices } from "@mantine/notifications";
import type { UserDto } from "@storeseeker/shared";
import type { QueryClient } from "@tanstack/react-query";
import { updatePreferences } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { EMAIL_ALERTS_NOTICES, EMAIL_ALERTS_WRITE_SCOPE } from "../model/constants";

type Snapshot = { previous: UserDto | null | undefined };

// After sign-out the session is null; nothing a late answer brings may sign that account back in
const sameAccount = (current: UserDto | null | undefined, id: string) =>
  current != null && current.id === id;

/**
 * PATCH /api/auth/preferences: the switch moves at once, the API's answer replaces the account,
 * and a failure moves it back and says why.
 */
export const emailAlertsMutation = (queryClient: QueryClient) => ({
  scope: EMAIL_ALERTS_WRITE_SCOPE,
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
