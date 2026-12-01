import { useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { verifyEmail } from "@/entities/user/api/auth.api";
import { userKeys } from "@/entities/user/api/query-keys";
import { ApiError } from "@/shared/api/base-api";

export type VerifyEmailState = "invalid" | "pending" | "verified" | "failed";

// How the API refuses a used, expired or malformed token
const BAD_LINK_CODES: readonly string[] = ["invalid_token", "validation_error"];

/**
 * POST /api/auth/verify once for the link's token. `failed` is any other error (the API is down),
 * so the page does not blame the link for it.
 */
export function useVerifyEmail(token: string | null): { state: VerifyEmailState; error: unknown } {
  const queryClient = useQueryClient();
  const { mutate, status, error } = useMutation({
    mutationFn: (value: string) => verifyEmail({ token: value }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.session }),
  });
  // StrictMode runs effects twice, and a second POST would find the token used
  const sentFor = useRef<string | null>(null);

  useEffect(() => {
    if (!token || sentFor.current === token) return;
    sentFor.current = token;
    mutate(token);
  }, [token, mutate]);

  if (!token) return { state: "invalid", error: null };
  if (status === "success") return { state: "verified", error: null };
  if (status === "error") {
    const badLink = error instanceof ApiError && BAD_LINK_CODES.includes(error.code);
    return { state: badLink ? "invalid" : "failed", error };
  }
  return { state: "pending", error: null };
}
