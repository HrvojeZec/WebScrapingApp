import { useState } from "react";
import { useLocation } from "react-router";
import { tokenFromSearch } from "../lib/token-from-search";

/**
 * The email link's token, read once when the page opens. PageTransition keeps a leaving page
 * mounted, and that copy already sees the next location without `?token=`; a live read would
 * flip it to "invalid link" while it fades out.
 */
export function useLinkToken(): string | null {
  const { search } = useLocation();
  const [token] = useState(() => tokenFromSearch(search));
  return token;
}
