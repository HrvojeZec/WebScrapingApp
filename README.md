# StoreSeeker

[![CI](https://github.com/HrvojeZec/WebScrapingApp/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/HrvojeZec/WebScrapingApp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/HrvojeZec/WebScrapingApp)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/HrvojeZec/WebScrapingApp)](https://github.com/HrvojeZec/WebScrapingApp/releases/latest)

StoreSeeker compares prices of phones, laptops, TVs, tablets and headphones in three Croatian web
shops. A worker on a home machine reads the shops' category pages twice a day, so every product
gets a price history, and the app tells you whether a sale is a real one and when a product on your
wishlist gets cheaper.

It is a portfolio project that runs locally: the demo starts with one command and needs no
account or secret.

![TVs from three shops, sorted by the biggest discount](docs/images/search.png)

| Home                                  | Product page and the same TV in another shop         |
| ------------------------------------- | ---------------------------------------------------- |
| ![Home page](docs/images/home.png)    | ![Product page](docs/images/product.png)             |
| **Wishlist with target prices**       | **On a phone**                                       |
| ![Wishlist](docs/images/wishlist.png) | ![The app on a 390 px phone](docs/images/mobile.png) |

"Osvježi cijene" (refresh prices) puts a job in the worker's queue, and the page follows it until
every shop has answered:

![Refreshing the prices of a category](docs/images/refresh.gif)

The interface is in Croatian; the code and the documentation are in English.

## Features

- **Search over the shops' products:** by name, category, shop, price range and discount, sorted
  by price or by the size of the discount. It searches StoreSeeker's own database, because the
  shops' `robots.txt` forbids their search pages.
- **Product page:** the price history chart, the lowest price of the last 30 days, the same product
  in the other shops (matched by EAN from the product page, or by a normalised title) and similar
  products.
- **Real or inflated sale:** a sale is checked against the lowest price of the 30 days before it,
  the rule Croatian law sets for shops, once StoreSeeker has that much history.
- **Fresh prices on request:** "Osvježi cijene" queues a crawl of a category, shows the place in
  the queue and the result per shop, at most once per category every 30 minutes.
- **Categories on demand:** five categories are always crawled; a signed-in user can add network
  gear, monitors, smartwatches or consoles ("Dodaj u praćenje"), which are then crawled for
  everyone.
- **Accounts:** email and password, a verification email, a new password by email, and deleting
  the account with all its data.
- **Wishlist and price alerts:** up to 20 products with an optional target price, saved with the
  heart or by pasting a product link from any of the three shops ("Po poveznici"), even one outside
  the crawled categories. The worker checks their product pages twice a day; a drop of at least 1 % (and to the target price, if one is set)
  rings the bell in the header and sends one email digest per check, which can be switched off.
- **Accessible:** WCAG 2.1 AA checked with axe on every page, full keyboard use, 360 px phones and
  reduced motion, all covered by the end-to-end tests.
- **Open about its data:** a page in the app explains which shops are read, how the bot behaves and
  how a shop can ask to be removed.

## Architecture

```mermaid
flowchart LR
  browser["Browser<br/>React SPA"] -->|"/api (same origin)"| api["API<br/>Express 5"]
  api <--> db[("MongoDB")]
  worker["Worker<br/>home machine"] <-->|"job queue, products,<br/>price history"| db
  worker -->|"HTTP + cheerio"| hn["Harvey Norman"]
  worker -->|"HTTP + cheerio"| links["Links"]
  worker -->|"Puppeteer<br/>(headless Chrome)"| emmezeta["Emmezeta"]
  worker -.->|"price drop digest"| smtp["SMTP (Gmail)"]
  api -.->|"verification and<br/>new password emails"| smtp
```

- **Web** (`apps/web`) talks only to the API, through a relative `/api` (the Vite proxy in
  development, nginx in Docker), so the session cookie stays on one origin.
- **API** (`apps/api`) serves search, product pages, accounts, the wishlist and notifications, and
  queues refresh jobs. It never contacts a shop.
- **Worker** (`apps/api/src/worker.ts`) is the only process that scrapes. It runs the queue one job
  at a time, crawls categories at 7 and 19 h and checks wishlist products at 8 and 20 h, then
  creates the notifications and sends the email digests. Shop servers block requests from cloud
  IP addresses, so it runs on a home machine and has no open port.
- **Shop adapters** (`apps/api/src/scraping/shops/`) are pure parsers over saved HTML, one folder per
  shop. Harvey Norman and Links have their prices in the first HTML and are read with cheerio;
  Emmezeta fills its listing from GraphQL after its scripts run, so it is read in headless Chrome.
- **Shared** (`packages/shared`) holds the zod schemas, DTO types and limits both apps use.

## Stack

| Part       | Technology                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------- |
| Web        | React 19, TypeScript, Vite, Mantine, TanStack Query, React Router, Recharts, motion         |
| Web layout | Feature-Sliced Design (`app`, `views`, `widgets`, `features`, `entities`, `shared`)         |
| API        | Node.js 26, Express 5, TypeScript, Mongoose 8, zod, pino, helmet, JWT in an httpOnly cookie |
| Scraping   | cheerio, Puppeteer, a polite HTTP client (robots.txt, one page per shop every 5 s)          |
| Database   | MongoDB 8                                                                                   |
| Tests      | Vitest, supertest, mongodb-memory-server, Playwright, axe                                   |
| Tooling    | npm workspaces, ESLint, Prettier, Husky, commitlint, GitHub Actions, Docker Compose         |

## Running it

### Docker: the demo in one command

Requirements: Docker Desktop (or Docker Engine with Compose 2).

```bash
git clone https://github.com/HrvojeZec/WebScrapingApp.git
cd WebScrapingApp
docker compose up -d --wait
```

Open **http://localhost:8080** (not `127.0.0.1`: the API accepts writes only from the origin it was
configured with). The first start builds the images and fills the `storeseeker-demo` database with
made-up shops and products with 60 days of price history; the app shows a "Demo podaci" banner.

- Sign-in works in Chrome, Edge and Firefox. Safari does not keep the session cookie on
  `http://localhost`, because the cookie is `Secure`.
- Emails are not sent: the verification and new password links are written to the API's log.
  `docker compose logs api` shows them; open the latest "Potvrdi e-mail adresu" link.
- "Osvježi cijene" says that the demo data is not refreshed.
- `docker compose down` stops the demo and keeps the data; `docker compose down -v` deletes it.

**Real prices:** the `worker` profile adds the worker with Chrome, and the web then shows the
`storeseeker` database instead of the demo one:

```bash
STORESEEKER_DB=storeseeker docker compose --profile worker up -d --wait
```

The worker sends real requests to the shops from your IP address. On an empty database it starts
with a crawl of every category (a few minutes); after that it follows the schedule and the
"Osvježi cijene" button. On Windows PowerShell set the variable first:
`$env:STORESEEKER_DB = "storeseeker"`.

The optional settings (another MongoDB, a JWT secret, real email) are described in
[.env.example](.env.example).

### Locally

Requirements: Node.js 26 and npm 11, and a MongoDB 8 server (local, or a free Atlas cluster).

```bash
npm install
cp apps/api/.env.example apps/api/.env   # then set MONGODB_URI and JWT_SECRET
npm run seed -w @storeseeker/api         # made-up data in the storeseeker-demo database
MONGODB_DB_NAME=storeseeker-demo npm run dev:api   # API on http://localhost:5000
npm run dev:web                          # web on http://localhost:5173
```

In PowerShell the fourth line is `$env:MONGODB_DB_NAME = "storeseeker-demo"; npm run dev:api`, or
set `MONGODB_DB_NAME=storeseeker-demo` in `apps/api/.env`.

`GET http://localhost:5000/api/health` reports `{"status":"ok","db":"up",...}`. Running the seed
again replaces the demo data. Without `MONGODB_DB_NAME` the API serves the database named in
`MONGODB_URI`, which the worker fills.

### Environment variables

The API and the worker read `apps/api/.env` ([apps/api/.env.example](apps/api/.env.example)):

| Variable               | Used by     | Description                                                                                                        |
| ---------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------ |
| `MONGODB_URI`          | API, worker | MongoDB connection string. Required.                                                                               |
| `MONGODB_DB_NAME`      | API, worker | Overrides the database in `MONGODB_URI`; `storeseeker-demo` serves the seed. The worker refuses the demo database. |
| `JWT_SECRET`           | API         | Signs the session cookies, at least 32 characters. Required by the API.                                            |
| `PORT`                 | API         | Default `5000`.                                                                                                    |
| `CLIENT_URL`           | API, worker | The web app's origin: CORS, the origin check on writes and the links in emails.                                    |
| `NODE_ENV`             | API         | `production` makes the session cookie `Secure`.                                                                    |
| `LOG_LEVEL`            | API, worker | pino level, default `info`.                                                                                        |
| `EMAIL_TRANSPORT`      | API, worker | `smtp`, `log` or `capture`. Empty: `smtp` when both SMTP variables are set, otherwise `log`.                       |
| `SMTP_USER`            | API, worker | Gmail address for `smtp`.                                                                                          |
| `SMTP_APP_PASSWORD`    | API, worker | Gmail app password (needs 2-Step Verification).                                                                    |
| `EMAIL_FROM_NAME`      | API, worker | Sender name, default `StoreSeeker`.                                                                                |
| `PUPPETEER_NO_SANDBOX` | worker      | `1` starts Chrome without its sandbox. Only the Docker worker sets it.                                             |

The web reads `apps/web/.env.local` ([apps/web/.env.example](apps/web/.env.example)), only in
`vite.config.ts`:

| Variable           | Description                                                                             |
| ------------------ | --------------------------------------------------------------------------------------- |
| `API_PROXY_TARGET` | Where `npm run dev` and `npm run preview` send `/api`. Default `http://localhost:5000`. |

Docker Compose reads an optional `.env` next to `docker-compose.yml`
([.env.example](.env.example)): `STORESEEKER_DB`, `MONGODB_URI`, `JWT_SECRET`, `EMAIL_TRANSPORT`,
`SMTP_USER` and `SMTP_APP_PASSWORD`. Every one has a default for the demo.

### The worker

```bash
npx --prefix apps/api puppeteer browsers install chrome   # once: npm 11 skips Puppeteer's download
npm run worker -w @storeseeker/api
```

It uses `apps/api/.env`, refuses the demo database, and on start catches up a missed crawl or
wishlist check once. Ctrl+C closes Chrome and puts an unfinished job back in the queue. `npm run store:set -w @storeseeker/api -- <harveynorman|links|emmezeta> off` switches a
shop off without deleting its data.

To start it at sign-in on Windows, add a task in Task Scheduler from a PowerShell opened with
"Run as administrator" (a task started by a sign-in needs it):

```powershell
schtasks /Create /TN "StoreSeeker worker" /SC ONLOGON /RL LIMITED `
  /TR "cmd /c cd /d C:\path\to\WebScrapingApp && npm run worker -w @storeseeker/api >> worker.log 2>&1"
```

`schtasks /Delete /TN "StoreSeeker worker" /F` removes it again. The Docker worker needs no task:
it restarts with Docker Desktop.

### Tests

```bash
npm run lint && npm run format:check && npm run typecheck
npm test                                       # unit tests of all workspaces
npm run test:integration -w @storeseeker/api   # API and database, in-memory MongoDB 8.0.13
npx playwright install chromium                # once, for the end-to-end tests
npm run test:e2e                               # builds the web, then Playwright
```

The first integration run downloads MongoDB (about 600 MB) into `~/.cache/mongodb-binaries`.
The end-to-end tests start the real API and the real worker over an in-memory MongoDB, with the
worker reading saved shop pages instead of the shops, so no test sends a request to a shop or a
real mail server, and none needs a secret. They cover search, filters, the product page, a price
refresh, accounts, the wishlist, notifications, axe, the keyboard and a 360 px phone. CI runs all
of them, plus a dependency audit and the Docker demo, on every pull request.

## Scraping ethics

Before a shop is added, its terms of use and its `robots.txt` are read in full, and a shop whose
terms forbid this use or are unclear about it is not added. The details per shop are in
[docs/data-sources.md](docs/data-sources.md).

- **Honest bot:** every request says `StoreSeekerBot/<version> (+https://github.com/HrvojeZec/WebScrapingApp)`.
  No stealth plugins, fake browsers, proxies or workarounds for 403, 429 or challenge pages.
- **robots.txt** is asked before every page, the browser included. Search pages are never
  requested.
- **Rate limits:** one page per shop every 5 seconds, a pause on 429 and backoff on server errors,
  two crawls a day plus refreshes limited to one per category every 30 minutes.
- **Headless Chrome only where needed:** chosen per shop because its prices need JavaScript, never
  to get past a block. It loads only the shop's own host and blocks images, fonts, analytics and
  ads.
- **Minimal data:** title, price, regular price, availability, product URL, image URL and EAN.
  Images are linked, never copied; descriptions are not stored. Accounts keep only an email
  address, a password hash, the wishlist and notifications.
- **Removal on request:** a shop can ask to be removed through an
  [issue form](https://github.com/HrvojeZec/WebScrapingApp/issues/new?template=data-removal.yml); one
  command switches it off.

Shops that are not included, and why:

| Shop          | Reason                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| Big Bang      | Its terms forbid using the site's content on other websites. Behind a Cloudflare challenge.          |
| eKupi         | Its terms forbid copying and redistributing the content.                                             |
| Instar        | Its terms treat unauthorised use of the site's texts and data as an infringement.                    |
| Svijet medija | Its terms claim an exclusive right to the content and ask for written consent to any commercial use. |
| Mall          | Answers an honest bot with a Cloudflare challenge; StoreSeeker does not work around it.              |

## What I'd do differently

- **A real job queue.** Jobs live in a MongoDB collection that one worker polls. It is enough for a
  single home machine, but a broker (or at least change streams) would scale and react faster.
- **Scraping from one home IP address.** The shops block cloud IP addresses, so the worker cannot
  run in CI or on a free host, and the demo's real data depends on a machine being on. Asking the
  shops for a feed, or using the price lists Croatian law now requires shops to publish, would be
  sturdier.
- **Made-up data for the demo.** The seed is synthetic because scraped data is not committed. An
  anonymised snapshot of real crawls would make the demo and the tests closer to reality.
- **End-to-end tests only in Chromium.** Firefox and WebKit would have caught the Safari cookie
  limitation of the Docker demo before it was documented.
- **Product matching by name.** No shop shows an EAN on its listings and Emmezeta has none at all,
  so most products are matched across shops by a normalised title. A catalogue with model numbers
  would match more products and never confuse two.
- **Tests from the first commit.** The thesis version scraped the shops' search pages and had no
  tests, so this version is a rewrite. Parsers over saved pages and a fake worker from day one
  would have let it grow instead.

## License

[MIT](LICENSE)
