import { NEXT_PARAM, ROUTES } from "@/shared/constants/routes";

// Any fixed origin works: a relative path resolves onto it, an absolute URL keeps its own
const SAME_ORIGIN = "https://storeseeker.invalid";
const AUTH_PAGES: readonly string[] = [ROUTES.login, ROUTES.register];

/** A same-origin path to return to, or ROUTES.home (also for the auth pages themselves). */
export function safeNextPath(next: string | null): string {
  // Browsers read "\" as "/", so "/\evil.example" would be protocol-relative
  if (!next?.startsWith("/") || next.startsWith("//") || next.includes("\\")) return ROUTES.home;

  let url: URL;
  try {
    url = new URL(next, SAME_ORIGIN);
  } catch {
    return ROUTES.home;
  }
  // The parser drops tabs and newlines, which can still turn the path into another origin
  if (url.origin !== SAME_ORIGIN || AUTH_PAGES.includes(url.pathname)) return ROUTES.home;
  return `${url.pathname}${url.search}${url.hash}`;
}

type PageLocation = { pathname: string; search: string; hash: string };

/** Where signing in from this page should lead back to; a sign-in page keeps its own `next`. */
export function returnPathFrom({ pathname, search, hash }: PageLocation): string {
  if (AUTH_PAGES.includes(pathname)) {
    return safeNextPath(new URLSearchParams(search).get(NEXT_PARAM));
  }
  return `${pathname}${search}${hash}`;
}
