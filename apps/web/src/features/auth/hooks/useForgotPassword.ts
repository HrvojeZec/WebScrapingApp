import type { ForgotPasswordBody } from "@storeseeker/shared";
import { useMutation } from "@tanstack/react-query";
import { forgotPassword } from "@/entities/user/api/auth.api";

/** POST /api/auth/forgot; success says nothing about whether the address has an account. */
export function useForgotPassword() {
  return useMutation({ mutationFn: (body: ForgotPasswordBody) => forgotPassword(body) });
}
