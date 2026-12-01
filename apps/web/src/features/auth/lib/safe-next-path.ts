import { NEXT_PARAM, ROUTES } from "@/shared/constants/routes";

// Any fixed origin works: a relative path resolves onto it, an absolute URL keeps its own
const SAME_ORIGIN = "https://storeseeker.invalid";
const AUTH_PAGES: readonly string[] = [ROUTES.login, ROUTES.register];
const TRAILING_SLASHES = /\/+$/u;

// Browsers read "\" as "/", so both "//x" and "/\x" are protocol-relative
const isPathOnThisSite = (path: string) =>
  path.startsWith("/") && !path.startsWith("//") && !path.includes("\\");

// The router matches routes ignoring case and a trailing slash, so "/Prijava/" is the same page
const isAuthPage = (pathname: string) =>
  AUTH_PAGES.includes(pathname.toLowerCase().replace(TRAILING_SLASHES, "") || ROUTES.home);

/** A same-origin path to return to, or ROUTES.home (also for the auth pages themselves). */
export function safeNextPath(next: string | null): string {
  if (!next || !isPathOnThisSite(next)) return ROUTES.home;

  let url: URL;
  try {
    url = new URL(next, SAME_ORIGIN);
  } catch {
    return ROUTES.home;
  }
  // The parser drops tabs and newlines and resolves dot segments ("/.//x" becomes "//x"), so the
  // parsed path is checked again
  if (url.origin !== SAME_ORIGIN || !isPathOnThisSite(url.pathname) || isAuthPage(url.pathname)) {
    return ROUTES.home;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

type PageLocation = { pathname: string; search: string; hash: string };

/** Where signing in from this page should lead back to; a sign-in page keeps its own `next`. */
export function returnPathFrom({ pathname, search, hash }: PageLocation): string {
  if (isAuthPage(pathname)) {
    return safeNextPath(new URLSearchParams(search).get(NEXT_PARAM));
  }
  return `${pathname}${search}${hash}`;
}
