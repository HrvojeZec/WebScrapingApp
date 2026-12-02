import { EMAIL_LINK_PATHS } from "@storeseeker/shared";
import { toSearchParams, type SearchState } from "@/shared/lib/search-params";

const SEARCH = "/pretraga";
const PRODUCT = EMAIL_LINK_PATHS.product;
const LOGIN = "/prijava";
const REGISTER = "/registracija";
const WISHLIST = "/lista-zelja";
/** The wishlist's tab in the URL, so another page can open "Po poveznici" */
export const WISHLIST_TAB = { param: "tab", links: "poveznice" } as const;
/** The query parameter that carries the page to return to after signing in */
export const NEXT_PARAM = "next";

function withNext(path: string, next: string): string {
  return `${path}?${new URLSearchParams({ [NEXT_PARAM]: next }).toString()}`;
}

/** Paths of the web app's pages. */
export const ROUTES = {
  home: "/",
  search: SEARCH,
  /** The search page for a search; default values stay out of the URL */
  searchWith: (state: Partial<SearchState>) => {
    const query = toSearchParams(state).toString();
    return query ? `${SEARCH}?${query}` : SEARCH;
  },
  product: (id: string) => `${PRODUCT}/${encodeURIComponent(id)}`,
  /** The route pattern of `product`, for the router */
  productPattern: `${PRODUCT}/:id`,
  /** How the data is collected: sources, the bot, its rules and removal requests (#50) */
  about: "/kako-prikupljamo-podatke",
  login: LOGIN,
  /** Sign-in that returns to `next` afterwards */
  loginWith: (next: string) => withNext(LOGIN, next),
  register: REGISTER,
  /** Registration that returns to `next` afterwards */
  registerWith: (next: string) => withNext(REGISTER, next),
  forgotPassword: "/zaboravljena-lozinka",
  /** The page the password reset email links to, with `?token=` */
  resetPassword: EMAIL_LINK_PATHS.resetPassword,
  /** The page the verification email links to, with `?token=` */
  verifyEmail: EMAIL_LINK_PATHS.verifyEmail,
  /** The signed-in account: address, verification, email alerts, sign-out and deletion */
  account: EMAIL_LINK_PATHS.account,
  privacy: "/privatnost",
  /** The signed-in account's saved products and their target prices */
  wishlist: WISHLIST,
  /** The wishlist's "Po poveznici" tab, where a product link is pasted */
  wishlistLinks: `${WISHLIST}?${WISHLIST_TAB.param}=${WISHLIST_TAB.links}`,
  /** Any path no other route matches */
  notFound: "*",
} as const;
