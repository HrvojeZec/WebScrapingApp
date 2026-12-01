import type { LoginBody } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";

/** POST /api/auth/login; the page leaves for `next` once the session in the cache has a user. */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: LoginBody) => login(body),
    onSuccess: (user) => queryClient.setQueryData(userKeys.session, user),
  });
}
