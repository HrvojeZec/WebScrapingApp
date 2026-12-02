# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-02

### Added

- End-to-end tests with Playwright (`npm run test:e2e`) over the built web and an E2E backend:
  an in-memory MongoDB with the demo seed and the three shops, the real API, and the real worker
  reading saved shop pages, so no request leaves for a shop and no secret is needed. They cover
  search, filters, sorting, the product page and "Osvježi cijene", and run in CI as the
  "End-to-end tests" job (#38)
- End-to-end tests for accounts (sign-up, the verification and password reset emails, sign-in
  back to the page it started from, deletion), the wishlist with its target price, and the
  notification bell after a price drop (#38)
- Accessibility and 360 px checks in the end-to-end tests: axe (WCAG 2.1 A and AA) on every page
  with and without reduced motion, no horizontal scroll or cut-off text on a 360 px phone, and
  keyboard use (skip link, search, filters, cards, the notification bell) (#48, #38)
- The demo in one command: `docker compose up -d --wait` builds the web (nginx) and the API,
  starts MongoDB, seeds the made-up data once and serves it at http://localhost:8080, with no
  account or secret. The optional `worker` profile runs the worker with Chrome for real prices.
  "Osvježi cijene" over the demo data now says that it is not refreshed, and the "Docker demo" CI
  job starts the demo on every pull request (#39)
- Four extra categories in the catalog, each with search keywords: network and routers, monitors,
  smartwatches and consoles, with their listings at Harvey Norman, Links and Emmezeta (checked
  against each shop's `robots.txt` and parsed from saved pages). They are not crawled yet: the
  schedule, "Osvježi cijene" and the web stay on the five core categories, and a refresh of an
  extra category is refused (#143)
- Tracked categories in the API: `GET /api/categories` lists every category with whether it is
  tracked, the enabled shops that sell it and its product count, and a signed-in user can add an
  extra category with `POST /api/categories/:slug/track`, which queues its first crawl and keeps it
  tracked for everyone. The schedule, "Osvježi cijene" and the search filters cover the tracked
  categories. Deleting an account keeps the category but forgets who added it. The owner can turn
  one off with `npm run category:set -w @storeseeker/api -- <slug> <on|off>` (#143)
- "Dodaj u praćenje" on the web: a search that finds nothing offers the untracked category its
  term names (or every untracked one), and "Još kategorija" on the home page lists them all. A
  signed-in user adds one and follows its first crawl per shop, after which its products appear;
  a guest is sent to sign in and back. The filters, the categories "Osvježi cijene" crawls, "Što
  pratimo" and the coverage sentence of an empty search now follow the tracked categories, and the
  data collection and privacy pages say which categories are crawled and what adding one stores
  (#143)
- Product links: `canonicalProductUrl` turns a pasted Links, Harvey Norman or Emmezeta product
  link (with tracking parameters, a hash, a trailing slash, `http://` or another host form) into
  the one URL of that page, and each shop's product page parser now also reads the product's id,
  title and image, with the id equal to the listing's so a later crawl updates the same product
  (#144)
- Tracking by link in the API and worker: `POST /api/wishlist/links` adds a known product to the
  wishlist at once, or queues one job per user and link (at most 3 waiting, each taking a wishlist
  place) that the worker reads under `robots.txt`; the product is saved for everyone and the item
  is marked as added by link. `GET /api/wishlist/links/pending` lists waiting and failed links,
  `DELETE /api/wishlist/links/:jobId` dismisses one, and deleting the account deletes them. A
  product no category lists leaves search, suggestions and deals 7 days after its price was last
  confirmed, while its page and wishlist item stay (#144)
- Tracking by link on the web: the wishlist has the tabs "Spremljeno" and "Po poveznici"
  (`/lista-zelja?tab=poveznice`). A pasted link is checked as it is typed, a new one waits in a
  row that says its place in the queue, that the worker is not running, that it is being read or
  why it failed (with "Makni"), and then becomes a normal wishlist row with its target price. The
  counter counts waiting links too, an empty search result points to the tab, and the privacy and
  data collection pages say what a pasted link stores and how such a product is read (#144)

### Changed

- The README now shows the app on real crawled prices (screenshots and a refresh GIF) and covers
  the features, an architecture diagram, the stack, running it with Docker or locally, the
  environment variables, the worker, the tests, the scraping rules, the shops left out and what I
  would do differently (#41)
- The environment test uses a made-up host under the reserved `.invalid` domain instead of one
  that looks like MongoDB Atlas, so secret scanning no longer reports it as a leaked credential
- Web design polish before v1.0.0: the home page shows what the app tracks (products, the five
  categories with their counts, the shops and when they were crawled) beside the search, and a
  phone no longer has two search fields there; a search that finds nothing says that only saved
  prices of those categories and shops are searched, and hides the filters, sorting and
  "Osvježi cijene", which could not help; "Osvježi cijene" names the categories it crawls; store
  crawl times read "danas u 12:28"; product cards lose the store button and show the discount
  beside the old price instead of twice; image frames are white; a price that never changed shows
  a sentence instead of a flat chart; the clear-filters button has its padding back

### Removed

- The old Docker setup (development servers with bind mounts and a private `.env`) (#39)

### Fixed

- A refresh no longer gives a part to a shop that sells none of its categories, so refreshing
  phones no longer reports Emmezeta as failed and the whole refresh as partial. When no enabled
  shop sells the asked categories, the refresh is refused before it counts against the limit (#38)
- Accessibility: product photos beside their title are hidden from screen readers, links in
  text are underlined, text fields show the same focus ring as buttons, and the wishlist link in the
  header is named by its visible text and count (#48)
- On a 360 px phone the notification bell no longer covers the end of the logo (#48)

## [0.5.0] - 2026-12-01

### Added

- Product page parsers for Harvey Norman, Links and Emmezeta: the current price, the regular price
  during a sale, availability and the EAN (Harvey Norman and Links; only with a valid check digit).
  Product pages are plain requests in every shop, Emmezeta included, and a page that is not a
  product page gives nothing. `scrape:live-check -- <shop> --product=<url>` checks one page by
  hand (#33)
- A wishlist check in the worker at 8:00 and 20:00: every wishlisted product of an enabled shop is
  read once from its own page, the longest unchecked first and at most 200 per job. It saves the
  price, availability and EAN by the same rule as a category crawl. A page robots.txt forbids is
  skipped, 404 and 410 make the product unavailable, and a page that is not a product page
  changes nothing (#34)
- Price drop notifications: after each wishlist check, an available product at least 1 % below
  the last notified price (or the price when it was added), and at or below the target price when
  there is one, gives its owner one notification. A rise does not move that baseline. The API
  lists the newest 30 with the unread count (`GET /api/notifications`) and marks them read
  (`POST /api/notifications/read` and `/read-all`). Notifications are kept for 90 days and go with
  the account (#34, #35)
- A notification bell in the header for signed-in users: the unread count (above 9 it shows
  "9+") pops when it grows, and the list shows each drop with the product, the old and the new
  price, "Ciljna cijena dosegnuta" when a target was set, and how long ago. A row opens the
  product and marks it read at once; "Označi sve kao pročitano" marks them all. The list is asked
  for again every 5 minutes and when the tab comes back. It spans the screen on a phone, Esc
  returns the focus to the bell, and rows come in without motion when animations are reduced.
  The target price hint and the privacy page now mention notifications (#35)
- A price drop email: after each wishlist check the worker sends every user with new
  notifications one digest, only to a verified address and only while email alerts are on. It
  lists up to 10 products with the shop, the old and the new price and a link to the product,
  counts the rest, and links to the account page to turn it off. `PATCH /api/auth/preferences`
  sets `emailAlerts` (on by default), and the "Obavijesti e-mailom" switch on the account page
  changes it at once (it moves back with a message if saving fails; an unverified address is told
  the emails wait for confirmation). The privacy page describes the digest and the setting. The
  worker now reads the email variables too, and every email has a white background (#36)

### Changed

- Sales are judged against the lowest price of the 30 days before they started, and only when
  the price history reaches that far back. Cards in search and in the deals row show "Stvarno
  −12 % prema najnižoj u 30 dana" or "Napuhana stara cijena" under the price, and the product page
  adds that lowest price. A product on sale since it was first seen, or with a shorter history,
  gets no verdict. The API returns `saleCheck` (`inflated`, `referencePriceCents`,
  `realDiscountPercent`) instead of `inflatedDiscount` on deals and the product page, and search
  pages add `saleChecks` by product id, read with one query (#46)

### Fixed

- The product page failed with "MantineProvider was not found" when the web app was built or
  started from a working directory with a lowercase drive letter (`c:\`, as in VS Code terminals
  on Windows). Vite resolved its root to `C:\` while the `@/` alias kept `c:\`, so the same files
  became two modules and Mantine was bundled twice. The alias now uses the path as it is on disk

## [0.4.0] - 2026-12-01

### Added

- Accounts with an e-mail address and a password: `POST /api/auth/register`, `login`, `logout` and
  `delete` (asks for the password again) and `GET /api/auth/me`. Passwords are hashed with bcrypt,
  and the session is a signed token in an httpOnly, `SameSite=Lax` cookie that lasts 7 days.
  Sign-in and registration are limited per IP, a wrong password and an unknown address get the
  same answer, and the API server now needs `JWT_SECRET` (#28)
- CSRF protection for signed-in requests: signing in also sets a `storeseeker_csrf` cookie, and
  every POST, PUT, PATCH and DELETE that carries the session must send its value in the
  `X-CSRF-Token` header (403 `invalid_csrf_token` otherwise). The web client sends it on its own.
  This adds to `SameSite=Lax` and the origin check (#28)
- E-mail verification and password reset with one-time links: registration sends a verification
  link, `POST /api/auth/verify/resend` sends a new one, `POST /api/auth/forgot` sends a reset link
  (the same answer whether the account exists or not), and `POST /api/auth/verify` and
  `POST /api/auth/reset` take the token. Links work once, expire after 24 hours (verification) or
  1 hour (reset) and are stored only as a SHA-256 hash. A new password ends every other session.
  Email goes through Gmail SMTP with an app password, or to the API log when SMTP is not set up
  (`EMAIL_TRANSPORT`, `SMTP_USER`, `SMTP_APP_PASSWORD`); a failed send never fails the request
  (#28, #29)
- Sign-in, registration and sign-out on the web: `/prijava` and `/registracija` pages checked by
  the API's own schemas as you type, with the API's answer (wrong password, address taken, too
  many attempts) above the button, a "Prikaži lozinku" toggle and focus on the first invalid
  field. After signing in the page returns to where it started (`?next=`, same-site paths only).
  The header shows "Prijava" for a guest and the address with "Odjava" for an account; signing out
  drops the account's cached data (#30)
- Account, email verification, password reset and privacy pages on the web: `/racun` (address,
  account date, verification with "Pošalji novu poveznicu", sign-out and deletion behind a
  password dialog) sends a guest to sign-in and back, `/potvrda-emaila` confirms the link once,
  `/zaboravljena-lozinka` always gives the same answer, `/nova-lozinka` signs in with the new
  password, and a used or broken link offers a new one. `/privatnost` (linked in the footer) says
  what is stored, what is not, which cookies are set and how to delete everything; its numbers
  come from the shared limits. The header menu gets "Račun" and sign-in gets "Zaboravljena
  lozinka?" (#30)
- Wishlist API for signed-in accounts: `GET /api/wishlist` (newest first),
  `PUT /api/wishlist/:productId` (adds the product with its current price, or sets or clears a
  target price) and `DELETE /api/wishlist/:productId`. A list holds up to 20 products, even when two are
  added at once (409 `wishlist_full`). Products of a disabled store are hidden and do not count,
  an unavailable product stays on the list, and deleting the account deletes the list (#32)
- Wishlist on the web: a heart on every product card and on the product page adds or removes the
  product at once (a guest goes to sign-in and comes back), with a pop and a few sparks that
  reduced motion turns off. The `/lista-zelja` page lists the saved products with their price
  now, the price they were added at and the change since, marks a reached target price and an
  unavailable product, and sets or clears a target price in whole euros. The header shows
  "Lista želja" with the number of saved products (#32)

### Security

- `cross-spawn` 7.0.6 → 7.1.2, a development dependency of ESLint and the git hooks, fixing a
  critical command injection on Windows when spawning batch files
  ([GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)). The fix is newer
  than the 7 day `min-release-age`, so it was installed on purpose after reviewing its diff

## [0.3.0] - 2026-11-30

### Added

- `@storeseeker/shared` package (`packages/shared`) with the zod schemas, DTO types, statuses,
  API error codes and limits that the API and the web app share (#16)
- API foundation on Express 5: JSON errors `{ error: { code, message } }` without stack traces,
  request validation with zod, helmet security headers, structured logs with pino, a 10 kB limit
  on JSON bodies, 415 for bodies that are not JSON, 403 for requests from other origins, and
  `GET /api/health` with the database status (#17)
- Data model for the new API: stores, products with prices in cents, a price history that gets a
  new point only when the price changes, keyword results, a keyword cache and scrape jobs that
  expire after 30 days. Stores are created on startup, and `npm run store:set` switches a store
  off or on (#18)
- Polite HTTP client for the scrapers: an honest `StoreSeekerBot` User-Agent, one request per
  store every 2 seconds, robots.txt checked before every page, retries with backoff on 5xx and
  network errors, a pause on 429, and no parsing of block pages, off-site redirects or bodies over
  5 MB (#19)
- Data model for crawling store categories: products keep the categories a store lists them in
  and a search text without diacritics, so `slusalice` finds "Slušalice". A complete crawl of a
  category marks products the store no longer lists anywhere as unavailable. Scrape jobs now crawl
  categories, by request or by schedule, and each crawl of a store category is logged for 90 days
  (#81)
- Demo data without the internet: `npm run seed` fills the separate `storeseeker-demo` database
  with three made-up stores, 60 days of price history, real and inflated sales and unavailable
  products. `MONGODB_DB_NAME` picks the database the API serves, and `GET /api/meta` tells the web
  app when it shows demo data. A sale counts as inflated when its regular price is higher than the
  lowest price in the 30 days before the sale (#82)
- Rate limit on the whole API: 1,000 requests per IP every 15 minutes, then 429 `rate_limited`
  with `resetAt` and the standard `RateLimit` headers (#82)
- Harvey Norman adapter: the category listings of phones, laptops, TVs, tablets and headphones
  are read from plain HTML with cheerio, with prices from Magento's machine-readable price
  attributes. `npm run scrape:live-check` fetches one listing page by hand (never in tests or CI)
  and can save it as a test fixture. `docs/data-sources.md` records why the shop's terms and
  robots.txt allow this, and which fields are stored (#83)
- Scrape worker (`npm run worker`), the only process that requests shop pages. It crawls every
  category at 7:00 and 19:00 and runs queued jobs one at a time, a user's request first. Each
  category has a page limit and a timeout, a blocked shop is left alone for the rest of the job,
  and only a complete crawl marks unlisted products as unavailable. A heartbeat tells whether
  the worker is online, Ctrl+C puts the current job back in the queue, and the worker refuses
  the demo database (#23)
- "Osvježi cijene" API: `POST /api/scrapes` queues a crawl of some or all categories and
  `GET /api/scrapes/:id` reports its progress, place in the queue and whether the worker is
  online. A click while a covering job is active returns that job, categories crawled in the last
  30 minutes queue nothing, and each IP may start 3 new jobs an hour (then 429 `rate_limited`
  with `resetAt`). `GET /api/health` now reports the worker too (#23)
- Search API over the stored products: `GET /api/products` searches titles without diacritics
  (every word, `galax` finds "Galaxa"), filters by store, category, price in euros and sales,
  sorts by relevance, price or discount, and counts stores and categories for the filters.
  `GET /api/products/:id` adds the lowest price in 30 days, whether the sale is inflated, the
  same product in other stores and similar ones; `/history` returns the price history for a
  number of days. `GET /api/deals` lists real sales before inflated ones, `GET /api/suggestions`
  completes a search, and `GET /api/stores` tells when each store was last crawled. Products of
  a disabled store are never shown (#24)
- Design system for the web app: color, type, radius and spacing tokens in a Mantine theme,
  Croatian price and date formats in Zagreb time, a price tag styled as a shelf label, a store
  badge and a product image with a placeholder. A test keeps every text color pair above WCAG AA,
  and `docs/design-system.md` describes the system. The page language is Croatian (#42)
- Motion system for the web app with `motion`: duration and easing tokens shared with Mantine's
  dialogs, menus and notifications, a fade between pages, and React Bits effects (BlurText,
  ShinyText, SpotlightCard, CountUp) behind the app's own components. Every animation stops when
  the system asks for reduced motion. React Bits licenses are in `THIRD_PARTY_NOTICES.md` (#43)
- App shell for the web app: a header with the logo and a search box on every page (below the
  logo on phones) with suggestions from the API, recent searches and validation, an honest footer
  (what the project is, where prices come from, not affiliated with the shops, the GitHub repo), a
  "Demo podaci" bar over the demo seed, a 404 page, a title per page and scroll to top on
  navigation. One HTTP client and TanStack Query read the API; a dead API shows "Poslužitelj
  trenutno ne odgovara" instead of a 404. ESLint keeps `fetch` in the client, queries in hooks
  and numbers in named constants (#44)
- Home page and search page on the new API. The home page has the search box, category
  shortcuts, today's biggest discounts (real sales first) and how it works. The search page reads
  the whole search from the URL (a broken parameter is dropped, the rest stays), answers from the
  database with and without diacritics, sorts the whole result from a labelled menu, pages with
  scroll to top, shows when each store was last crawled and has "Osvježi cijene", which queues a
  crawl of the result's categories and shows the queue position and status per store. Product
  cards have equal height, the price in the same place and open the store in a new tab (#26)
- Search filters: several stores and categories at once, each with its product count (an option
  with no products is shown but disabled), a price range in whole euros applied on Enter or when
  leaving the fields (a range with the lower bound above the upper one shows a message and sends
  no request), "Samo sniženo" and "Očisti filtere". The panel stands beside the results on wide
  screens and opens as a bottom drawer from "Filteri (n)" on phones. Filters live in the URL with
  the sort and the page, and the cards rearrange smoothly when they change, without motion when
  reduced motion is on (#45)
- Product page at `/proizvod/:id`: the image flies over from the product card and back, the price
  label, the lowest price of the last 30 days (or "Povijest od <date>" while the history is
  shorter), whether a sale is real or measured from an inflated price, a link to the store in a
  new tab, a step chart of the price history of the last 90 days that draws itself (without motion
  when reduced motion is on), and the same product in other stores apart from similar products,
  with the cheapest one in stock labelled "Najniža cijena". An unknown or malformed id shows "Ovaj
  proizvod ne postoji ili je uklonjen" with a link to the search. The chart (`@mantine/charts`
  with `recharts`) loads in a chunk of its own with the product page (#27)
- Headless Chrome (Puppeteer) as a second page source, for shops whose prices JavaScript fills
  in. It follows the HTTP client's rules: the bot User-Agent, robots.txt before every page and
  after a redirect, the same queue per shop and the same pause on 429. It loads only the shop's
  own host and blocks images, fonts, the favicon and other hosts. It reads the page once the
  product cards stop changing, never repeats a page, relaunches after a crash and closes with the
  worker. `scrape:live-check` opens a browser shop in it (#22)
- Links shop: the category listings of phones, laptops, TVs, tablets and headphones are read from
  plain HTML with cheerio, following `?pagenumber=N` pages, which robots.txt allows. A product
  whose cart button is disabled is stored as unavailable. `docs/data-sources.md` records why the
  shop's terms and robots.txt allow this
- Emmezeta shop: TV and headphone listings, which the shop's app fills in with JavaScript, are
  rendered in headless Chrome and read page by page as `?p=N`. The price is the one everyone pays;
  a Klub price for logged-in members is ignored, and a clearance price counts as a sale. The
  browser switches service workers off, so every page is a network request through the queue and
  the filter, and the shop's app does not load the first page twice (#22)
- The product page finds the same product in other shops by EAN or by a match key built from the
  title: lowercase words without diacritics, joined memory sizes (`6/128 GB` is `6gb 128gb`),
  one name per colour, and without product type words or specs one shop writes and another
  leaves out (phone screen size, OS version, ports, panel type, energy class). Model, memory,
  colour and TV size stay in the key, and a used, display or open box unit never equals a new
  one. Similar products share the brand and a category and at least half of the key's words,
  most alike first (#102)
- "Kako prikupljamo podatke" page, linked from the footer: the shops the data comes from, the
  bot's User-Agent, the rules it follows (robots.txt, no search pages, one page every 5 seconds
  per shop, crawls twice a day), what is stored and what is not, that the project is not
  affiliated with the shops, and how a shop asks for its data to be removed. A data removal issue
  form, and tests that fail when a product field is added to the schema or a listing URL stops
  being allowed by a shop's saved robots.txt (#50)

### Changed

- Search keywords are normalized (Unicode NFC, trimmed, single spaces, lowercase) and validated
  the same way in the API and the web app: 2 to 60 characters, letters including Croatian
  diacritics, digits, spaces and `- + . /` (#16)
- `npm run dev -w @storeseeker/api` runs the API with `tsx watch` instead of tsc and nodemon,
  and the API package is MIT licensed like the repository (#17)
- Harvey Norman is the first shop, next to three demo stores for the seed, and the polite HTTP
  client waits 5 seconds between two requests to the same store. `npm run store:set` takes
  `harveynorman` (#81)
- The API no longer creates the stores on startup, so it never adds a real shop to the demo
  database. `npm run store:set` creates them and refuses to write to the demo database (#82)
- A category crawl may read up to 30 pages instead of 10, because Harvey Norman shows 10 products
  per page and its biggest category has 20 pages (#83)
- The web app runs on React 19, Mantine 9, react-router 8 in data mode and Vite 8. IBM Plex Sans
  is self-hosted through `@fontsource` instead of the Inter files, and the PostCSS config moved
  next to `vite.config.ts`, where Vite finds it (#25)
- The web app follows Feature-Sliced Design (`app`, `views`, `widgets`, `features`, `entities`,
  `shared`) with `@/` imports, and ESLint stops a slice from importing a layer above it or a
  sibling slice. The web calls a relative `/api`, which Vite proxies to the API in dev and
  preview (`API_PROXY_TARGET` replaces `VITE_API_URL`). The web has unit tests with Vitest (#84)

### Removed

- The internal scrape executor on port 5001, the `/api/scrape` and `/api/status` routes, and
  the `PORT_STATUS` and `EXECUTE_URL` variables. Scraping returns with the job queue (#17)
- The old product, scrape and store models, the `/api/products` routes, the Sancta Domenica
  store and its logo, and the old Puppeteer scrapers. The web app shows no products until it is
  rebuilt on the new API (#18)
- Mall and Big Bang, store logos, keyword results and the keyword cache, and the daily scrape
  limits per IP, user and in total (#81)
- The scroll animations (AOS), the image slider (react-slick), the product image carousel,
  dayjs and the duplicate `tabler-icons-react` package from the web app (#25)
- The old home and results pages, their data contexts, the `/rezultati/:keyword` route and
  `@mantine/form` from the web app (#26)
- `puppeteer-extra` and its stealth plugin: the browser says it is a bot, like the HTTP client
  (#22)

### Fixed

- The API answered errors with Express's HTML page, or with a 500 for unknown routes, because the
  error handler had three parameters instead of four (#76)
- `npm start` failed since v0.1.0, because the build did not copy the store logos the API read
  at startup (#18)
- The web app repeated every request three times while the API was not running, which filled
  the console with 502 errors. It now repeats only the API's own server errors
- Buttons, checkboxes, switches and pages of results showed the arrow instead of the hand, and
  most clickable elements did not react to the pointer. They now show the hand, lift or darken on
  hover, sink on a press and have a visible keyboard focus ring, also on the dark header

## [0.2.0] - 2026-11-24

### Added

- MIT license, security policy, pull request template and this changelog (#6)
- Shared tooling at the repository root: one ESLint 9 and Prettier config, husky hooks with
  lint-staged and commitlint, and Node 26 and npm 11 pinned through `.nvmrc`, `engines` and
  `.npmrc` (#7)
- `.env.example` files for the API and the web app (#11)
- CI on GitHub Actions for pull requests and pushes to `develop` and `master`: lint, format,
  typecheck, unit tests and build, API integration tests against MongoDB 8.0.13, and an audit of
  production dependencies that fails on high or critical advisories. Pull request titles are
  validated as Conventional Commits, labels follow the branch name, and Dependabot opens weekly
  updates against `develop` (#14)
- Dependabot also skips major upgrades of `@vitejs/plugin-react`, `@eslint/js` and
  `slick-carousel`, which move together with Vite 8, ESLint 10 and the v0.3 carousel rework (#14)

### Changed

- The client and server now live in npm workspaces, `apps/web` and `apps/api`, with one lockfile
  at the repository root (#5)
- The codebase is formatted with Prettier, and all files use LF line endings (#8)
- The README describes the project and the ongoing refactor instead of scraper selector notes (#6)
- API tests run on Vitest, split into unit and integration projects, next to the code they test
  (#10)
- Puppeteer 25, mongodb-memory-server 11 with MongoDB 8.0.13 for tests (the version on Atlas) and
  rimraf 6; scrapers run headless (#15)
- The API uses ES module `import` and `export` throughout, `npm run lint` passes with no errors,
  and lint-staged runs ESLint on staged files (#12)

### Removed

- The old workflow, which ran on Node 18 against the removed `Server/` folder (#14)
- The store suggestion form on the home page, which wrote to an unauthenticated endpoint (#13)
- Unused or redundant packages: `fs`, `path`, `node-fetch`, `body-parser`, a direct `mongodb`,
  `@types/mocha` and `@tabler/icons` (#15)
- The scraper test that launched Chrome against hand-written HTML of a site that no longer exists;
  fixture-based parser tests replace it in v0.3.0 (#15)

### Fixed

- Building the web app from the repository root no longer fails on Windows because of an unused
  inline style in `index.html` (#5)
- The web build type-checks again (it used to run `tsc` without project references and hid 10
  type errors), the store filter uses Mantine 7's `renderOption`, and the Inter font loads instead
  of falling back to a system font (#9)
- API errors such as "no products found" return their status code (404, 400) instead of 500, and
  the store and product test suites run again (#10)
- The API reads its configuration from the environment and validates it at startup: the database
  URI, CORS origin and ports are no longer hardcoded, it exits with a list of missing or invalid
  variables, and it connects to the database before it accepts requests. The web app reads the
  API URL from `VITE_API_URL` (#11)
- The web app builds on case-sensitive file systems such as Linux: five stylesheets imported
  `Variables.module.scss`, but the file is `variables.module.scss` (#14)

### Security

- Removed unauthenticated endpoints: `DELETE /api/products/delete-products` (anyone could delete
  products, including all of them through a query operator in the body), `POST /api/storeData/add`,
  the unbounded `GET /api/products` and `GET /api/products/scrapeId`, which passed the query string
  to the database (#13)
- The internal scrape executor listens on 127.0.0.1 only, and both it and `POST /api/scrape`
  reject a keyword that is not a non-empty string (#13)
- The Mall scraper accepts image URLs only on the `https://www.mall.hr` origin instead of
  checking their prefix (#13)
- Patched dependencies: `npm audit` goes from 18 advisories (11 high) to 6 (1 high). Express,
  Mongoose and Axios start at patched versions. The remaining high advisory is in the Vite 5 dev
  server, which now listens on localhost only; the Vite 8 and React Router 7 upgrades follow in
  #25 (#15)

## [0.1.0] - 2026-11-24

Baseline tag before the refactor, on the code as of August 2025: the original thesis project with
Mall and Sancta Domenica scrapers, an Express and MongoDB API and a React client.

[Unreleased]: https://github.com/HrvojeZec/WebScrapingApp/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/HrvojeZec/WebScrapingApp/compare/v0.5.0...v1.0.0
[0.5.0]: https://github.com/HrvojeZec/WebScrapingApp/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/HrvojeZec/WebScrapingApp/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/HrvojeZec/WebScrapingApp/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/HrvojeZec/WebScrapingApp/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/HrvojeZec/WebScrapingApp/releases/tag/v0.1.0
