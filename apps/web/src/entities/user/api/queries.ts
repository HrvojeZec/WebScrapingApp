import { queryOptions } from "@tanstack/react-query";
import { SESSION_STALE_MS } from "../model/constants";
import { fetchSession } from "./auth.api";
import { userKeys } from "./query-keys";

// Sign-in, registration and sign-out write the session into the cache themselves, so it only
// needs a refetch when another tab may have changed it
export const sessionQuery = () =>
  queryOptions({
    queryKey: userKeys.session,
    queryFn: fetchSession,
    staleTime: SESSION_STALE_MS,
  });
