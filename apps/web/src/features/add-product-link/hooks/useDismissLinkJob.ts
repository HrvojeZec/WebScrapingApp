import { notifications } from "@mantine/notifications";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PendingLinksDto } from "@storeseeker/shared";
import { wishlistKeys } from "@/entities/wishlist/api/query-keys";
import { dismissLinkJob } from "@/entities/wishlist/api/wishlist.api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { DISMISS_LINK_KEY } from "../model/constants";

/** "Makni" on a failed link: the row goes at once; a failure brings it back and says why. */
export function useDismissLinkJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: DISMISS_LINK_KEY,
    mutationFn: dismissLinkJob,
    onMutate: async (jobId: string) => {
      await queryClient.cancelQueries({ queryKey: wishlistKeys.pendingLinks });
      queryClient.setQueryData<PendingLinksDto>(
        wishlistKeys.pendingLinks,
        (pending) => pending && { jobs: pending.jobs.filter((job) => job.id !== jobId) },
      );
    },
    onError: (error: Error) => {
      notifications.show({ color: "rise", message: apiErrorMessage(error) });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: wishlistKeys.pendingLinks }),
  });
}
