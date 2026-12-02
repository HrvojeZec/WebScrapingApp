// Relative on purpose: Vite proxies /api to the API, so the web and the API share one origin.
const API = "/api";

/** Paths of the API endpoints the web calls. */
export const API_ROUTES = {
  health: `${API}/health`,
  meta: `${API}/meta`,
  stores: `${API}/stores`,
  products: `${API}/products`,
  product: (id: string) => `${API}/products/${encodeURIComponent(id)}`,
  productHistory: (id: string) => `${API}/products/${encodeURIComponent(id)}/history`,
  deals: `${API}/deals`,
  suggestions: `${API}/suggestions`,
  categories: `${API}/categories`,
  trackCategory: (slug: string) => `${API}/categories/${encodeURIComponent(slug)}/track`,
  scrapes: `${API}/scrapes`,
  scrape: (id: string) => `${API}/scrapes/${encodeURIComponent(id)}`,
  wishlist: `${API}/wishlist`,
  wishlistItem: (productId: string) => `${API}/wishlist/${encodeURIComponent(productId)}`,
  wishlistLinks: `${API}/wishlist/links`,
  wishlistPendingLinks: `${API}/wishlist/links/pending`,
  wishlistLink: (jobId: string) => `${API}/wishlist/links/${encodeURIComponent(jobId)}`,
  notifications: {
    list: `${API}/notifications`,
    read: `${API}/notifications/read`,
    readAll: `${API}/notifications/read-all`,
  },
  auth: {
    me: `${API}/auth/me`,
    login: `${API}/auth/login`,
    register: `${API}/auth/register`,
    logout: `${API}/auth/logout`,
    verify: `${API}/auth/verify`,
    verifyResend: `${API}/auth/verify/resend`,
    forgot: `${API}/auth/forgot`,
    reset: `${API}/auth/reset`,
    delete: `${API}/auth/delete`,
    preferences: `${API}/auth/preferences`,
  },
} as const;
