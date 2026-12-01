import { notifications } from "@mantine/notifications";
import type { RegisterBody } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { register } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";
import { removeUserQueries } from "@/shared/api/user-queries";
import { AUTH_NOTICES } from "../model/constants";

/** POST /api/auth/register; the new account is signed in at once. */
export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: RegisterBody) => register(body),
    onSuccess: (user) => {
      // A session that ended without sign-out (another tab, expiry) leaves its account's data
      removeUserQueries(queryClient);
      queryClient.setQueryData(userKeys.session, user);
      notifications.show({ message: AUTH_NOTICES.registered, color: "drop" });
    },
  });
}
