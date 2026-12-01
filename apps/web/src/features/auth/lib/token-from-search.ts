import { authTokenSchema } from "@storeseeker/shared";

const TOKEN_PARAM = "token";

/** The one-time token of an email link, or null when the link carries none the API would take. */
export function tokenFromSearch(search: string): string | null {
  const tokens = new URLSearchParams(search).getAll(TOKEN_PARAM);
  if (tokens.length !== 1) return null;
  const result = authTokenSchema.safeParse(tokens[0]);
  return result.success ? result.data : null;
}
