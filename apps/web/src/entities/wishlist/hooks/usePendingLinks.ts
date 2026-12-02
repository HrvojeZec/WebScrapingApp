import { useEffect, useMemo, useRef } from "react";
import type { LinkJobDto } from "@storeseeker/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { pendingLinksQuery } from "../api/queries";
import { activeLinkIds, settledSince } from "../lib/pending-links";
import { refetchUnlessWriting } from "../lib/wishlist-writes";

const NO_JOBS: LinkJobDto[] = [];

/**
 * The account's pasted links the worker has not turned into wishlist items: waiting, running or
 * failed in the last day. When one of them finishes, the wishlist is read again for its item.
 */
export function usePendingLinks() {
  const { user } = useCurrentUser();
  const signedIn = user !== null;
  const queryClient = useQueryClient();
  const query = useQuery({ ...pendingLinksQuery(), enabled: signedIn });
  const jobs = signedIn ? (query.data?.jobs ?? NO_JOBS) : NO_JOBS;
  const active = useMemo(() => activeLinkIds(jobs), [jobs]);
  const before = useRef<ReadonlySet<string>>(active);

  useEffect(() => {
    if (settledSince(before.current, jobs)) refetchUnlessWriting(queryClient);
    before.current = active;
  }, [jobs, active, queryClient]);

  return { jobs, activeCount: active.size, isPending: signedIn && query.isPending };
}
