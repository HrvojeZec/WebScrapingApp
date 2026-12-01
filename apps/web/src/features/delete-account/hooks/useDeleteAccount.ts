import { notifications } from "@mantine/notifications";
import type { DeleteAccountBody } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { deleteAccount } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";
import { removeUserQueries } from "@/shared/api/user-queries";
import { ROUTES } from "@/shared/constants/routes";
import { DELETE_ACCOUNT_NOTICES } from "../model/constants";

/** POST /api/auth/delete; the browser leaves for the home page, then forgets the account. */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (body: DeleteAccountBody) => deleteAccount(body),
    onSuccess: async () => {
      // Home first, and committed at once: the router renders a new location in a transition, so
      // the session's urgent update would otherwise reach the account page's guard first and send
      // the browser to sign-in
      await navigate(ROUTES.home, { replace: true, flushSync: true });
      removeUserQueries(queryClient);
      queryClient.setQueryData(userKeys.session, null);
      notifications.show({ message: DELETE_ACCOUNT_NOTICES.deleted });
    },
  });
}
