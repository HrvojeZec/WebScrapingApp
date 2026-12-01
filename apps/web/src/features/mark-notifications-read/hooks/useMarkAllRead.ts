import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markAllReadMutation } from "../lib/read-mutations";

/** Marks every notification of the account read at once. */
export function useMarkAllRead(): () => void {
  const { mutate } = useMutation(markAllReadMutation(useQueryClient()));
  return () => mutate();
}
