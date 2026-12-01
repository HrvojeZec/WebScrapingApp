import type { UserDto } from "@storeseeker/shared";
import { useQuery } from "@tanstack/react-query";
import { sessionQuery } from "../api/queries";

/** The signed-in account; `user` is null for a guest and while the session is loading. */
export function useCurrentUser(): { user: UserDto | null; isPending: boolean } {
  const { data, isPending } = useQuery(sessionQuery());
  return { user: data ?? null, isPending };
}
