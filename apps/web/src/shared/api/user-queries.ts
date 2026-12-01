import type { QueryClient } from "@tanstack/react-query";

/** Query `meta` of every query whose data belongs to the signed-in account. */
export const USER_SCOPE = { scope: "user" } as const;

/**
 * Drops the account's queries from the cache on sign-out or account deletion, so the next person
 * at this browser never sees them; products and stores stay cached.
 */
export function removeUserQueries(client: QueryClient): void {
  client.removeQueries({ predicate: (query) => query.meta?.scope === USER_SCOPE.scope });
}
