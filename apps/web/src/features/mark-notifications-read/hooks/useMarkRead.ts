import type { NotificationsDto } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationKeys } from "@/entities/notification/api/query-keys";
import { markReadMutation } from "../lib/read-mutations";

/** Marks one notification read at once; one already read sends nothing. */
export function useMarkRead(): (id: string) => void {
  const queryClient = useQueryClient();
  const { mutate } = useMutation(markReadMutation(queryClient));
  return (id) => {
    const list = queryClient.getQueryData<NotificationsDto>(notificationKeys.list);
    if (list?.items.find((item) => item.id === id)?.read) return;
    mutate(id);
  };
}
