import { notifications } from "@mantine/notifications";
import type { ResetPasswordBody } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { resetPassword } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";
import { removeUserQueries } from "@/shared/api/user-queries";
import { ROUTES } from "@/shared/constants/routes";
import { AUTH_NOTICES } from "../model/constants";

/** POST /api/auth/reset; the account is signed in with the new password and goes home. */
export function useResetPassword() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (body: ResetPasswordBody) => resetPassword(body),
    onSuccess: async (user) => {
      // The link may open in a browser where another account is signed in
      removeUserQueries(queryClient);
      queryClient.setQueryData(userKeys.session, user);
      await navigate(ROUTES.home, { replace: true });
      notifications.show({ message: AUTH_NOTICES.passwordReset, color: "drop" });
    },
  });
}
