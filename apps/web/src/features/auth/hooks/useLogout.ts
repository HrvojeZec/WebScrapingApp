import { notifications } from "@mantine/notifications";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { logout } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { removeUserQueries } from "@/shared/api/user-queries";
import { AUTH_NOTICES } from "../model/constants";

/** POST /api/auth/logout; the account's cached data goes with the session. */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      removeUserQueries(queryClient);
      queryClient.setQueryData(userKeys.session, null);
      notifications.show({ message: AUTH_NOTICES.loggedOut });
    },
    onError: (error) =>
      notifications.show({
        title: AUTH_NOTICES.logoutFailed,
        message: apiErrorMessage(error),
        color: "rise",
      }),
  });
}
