const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const LIMITS = {
  requestIntervalMs: 5_000,
  // A crawl counts as complete only when it reaches the last page, so this must cover a category.
  // Harvey Norman shows 10 products per page; its biggest category had 20 pages on 25.11.2026
  pagesPerCategory: 30,
  categoryCrawlTimeoutMs: 5 * MINUTE_MS,
  refreshCooldownMs: 30 * MINUTE_MS,
  refreshesPerIpPerHour: 3,
  wishlistMax: 20,
  // A pasted product link; real ones are under 200 characters, tracking parameters included
  linkUrlMax: 500,
  // Links one user may have waiting for the worker; each also takes a wishlist place
  linkJobsActivePerUser: 3,
  // A product added by link that no category lists leaves search when not seen for this long
  linkProductStaleDays: 7,
  // Mongo deletes older scrape jobs (TTL), pasted links with them
  jobTtlDays: 30,
  priceChecksPerDay: 2,
  // Product pages one wishlist job may request; the longest unchecked go first
  priceCheckProductsMax: 200,
  // Mongo deletes older notifications (TTL); the bell shows the newest of them
  notificationTtlDays: 90,
  notificationsListMax: 30,
  // Products one price-drop email lists by name; the rest are counted ("i još N")
  digestItemsMax: 10,
  passwordMinLength: 8,
  // bcrypt reads only the first 72 bytes
  passwordMaxBytes: 72,
  sessionTtlMs: 7 * DAY_MS,
  loginAttempts: { max: 10, windowMs: 15 * MINUTE_MS },
  verifyTokenTtlMs: 24 * HOUR_MS,
  resetTokenTtlMs: HOUR_MS,
  // Registration, a new verification link and a forgotten password all send email
  authEmailsPerIpPerHour: 5,
  // One email of a kind per address in this time, so nobody can flood someone else's inbox
  authEmailCooldownMs: 2 * MINUTE_MS,
  // Per IP over all of /api; high enough for the web polling a refresh every scrapePollIntervalMs
  apiRequests: { max: 1_000, windowMs: 15 * MINUTE_MS },
  workerOfflineAfterMs: 2 * MINUTE_MS,
  scrapePollIntervalMs: 1_500,
  pageSizeDefault: 24,
  pageSizeMax: 48,
  pageMax: 100,
  priceFilterMaxEuros: 100_000,
  searchTermMinLength: 2,
  searchTermMaxLength: 60,
  historyDaysDefault: 90,
  historyDaysMax: 365,
  lowestPriceWindowDays: 30,
  suggestionsMax: 8,
  similarProductsMax: 4,
  dealsDefault: 12,
  dealsMax: 24,
  limitTimeZone: "Europe/Zagreb",
} as const;
