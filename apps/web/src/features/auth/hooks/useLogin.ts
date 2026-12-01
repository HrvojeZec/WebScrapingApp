import type { LoginBody } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";
import { removeUserQueries } from "@/shared/api/user-queries";

/** POST /api/auth/login; the page leaves for `next` once the session in the cache has a user. */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: LoginBody) => login(body),
    onSuccess: (user) => {
      // A session that ended without sign-out (another tab, expiry) leaves its account's data
      removeUserQueries(queryClient);
      queryClient.setQueryData(userKeys.session, user);
    },
  });
}
