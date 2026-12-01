import { useMutation } from "@tanstack/react-query";
import { resendVerification } from "@/entities/user/api/auth.api";

/** POST /api/auth/verify/resend; the button shows the outcome next to itself. */
export function useResendVerification() {
  return useMutation({ mutationFn: resendVerification });
}
