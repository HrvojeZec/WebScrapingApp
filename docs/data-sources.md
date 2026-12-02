# Data sources

StoreSeeker reads public category listings of Croatian web shops to compare prices and keep a price
history. Before a shop is added, its terms of use and its `robots.txt` are read in full. A shop whose
terms forbid this use, or are unclear about it, is not added.

What every adapter follows:

- An honest User-Agent, `StoreSeekerBot/<version> (+https://github.com/HrvojeZec/WebScrapingApp)`,
  without stealth plugins, fake browsers or workarounds for 403, 429 or challenge pages.
- `robots.txt` is checked before every page, and the file is read again once a day. Search pages
  are never requested.
- At most one page per shop every 5 seconds (a plain request, or a page load in the browser below),
  with a pause on 429 and backoff on server errors.
- The price is the one-off price every visitor pays online. Member or club prices, instalment
  prices and store-only prices are not read; the crossed-out price is stored as the regular price.
- Only these fields are stored: product title, price, regular price, product URL, image URL,
  availability and EAN (from the product page, and only with a valid check digit). Images are
  linked, never copied. Product descriptions are not stored.
- A product page is read for a product already found on a listing, or once when a signed-in user
  pastes its link (one request, under the same `robots.txt` rules; a page `robots.txt` forbids is
  never requested). Every shop has the price on its product page in the first HTML, so product
  pages are always plain requests, never the browser. The listing stays the source of the title
  and the image; a product first read from its link keeps the page's until a crawl lists it.
- Crawls run from one home machine, twice a day on a schedule or when a user asks for fresh prices
  (at most once per category every 30 minutes).

A shop whose prices only appear after its JavaScript runs is read in headless Chrome
(Puppeteer), under the same rules:

- The browser is chosen per shop, never as an answer to a 403, 429 or challenge page.
- It sends the same User-Agent, asks `robots.txt` before each page (and again after a redirect),
  waits for the shop's turn in the same queue as plain requests and pauses on 429 the same way.
- It loads only the shop's own host, plus a host an adapter names because the prices come from
  there. Images, fonts, video, the favicon and every other host (analytics, ads, chat) are
  blocked, so a visit
  costs the shop less and never counts in anyone's statistics.
- It waits for the product cards to appear and stop changing, not for the network to go quiet.
- Each page load is one request: a failed or slow page is not repeated.
- Service workers are switched off, so every page comes from the network through the same queue
  and filter, and a shop app that reloads itself once its service worker takes over never loads a
  page twice.

## Harvey Norman (harveynorman.hr)

Checked on 25 November 2026.

### Terms

- General terms: <https://www.harveynorman.hr/opci-uvjeti-poslovanja> links to the web shop terms,
  <https://www.harveynorman.hr/opci-uvjeti-poslovanja-web-trgovina> (dated 1 January 2024), plus
  separate terms for the physical stores and for kitchens.
- **Conclusion: allowed.** The web shop terms cover only the sale between the shop and a buyer:
  ordering, prices, payment, delivery, warranty, returns, personal data and disputes. They contain
  no clause on copying site content, using it on other websites, intellectual property, automated
  access or "personal use only".
- Relevant wording:
  - 3.1: "Opći uvjeti primjenjuju se između Kupca i trgovačkog društva Harvey Norman d.o.o. […]
    vezano uz naručivanje proizvoda od strane Kupca putem internet trgovine" (the terms apply
    between the buyer and the shop, to ordering products).
  - 3.5: "Opisi i specifikacije proizvoda dobiveni su od strane dobavljača […]. Fotografije
    proizvoda mogu biti dobivene od strane dobavljača" (descriptions and photos come from
    suppliers). StoreSeeker stores neither descriptions nor image files.
  - 3.10: "Ponuda vrijedi za narudžbe u količinama primjerenim za kućanstvo odnosno osobnu
    upotrebu" (the offer is for household quantities). This limits order sizes, not the use of
    the website.
  - 3.18: during a sale the shop shows the lowest price of the 30 days before the sale, as the law
    requires. StoreSeeker's inflated-sale flag uses the same 30-day rule on its own history.

### robots.txt

<https://www.harveynorman.hr/robots.txt> has one group, `User-agent: *`. Rules that matter here:

- `Disallow: /catalogsearch/`: search pages. StoreSeeker searches its own database instead.
- `Disallow: /catalog/product/view/`: some listing links use this path. StoreSeeker stores the
  link but never requests it.
- `Disallow` for sorting, filters and page size (`product_list_order`, `product_list_mode`,
  `product_list_limit`, `product_list_dir`, `?cat=`, `?price=`, `ow_` parameters). StoreSeeker
  only uses the default listing and its `?p=N` pages, which are allowed.

### What is crawled

The listing is plain HTML (Magento), so no browser is needed. It shows 10 products per page and
lists only products that can be bought, so a product is available while a complete crawl lists it.
The listing has no EAN.

| Category   | Listing URLs                                                           | Pages on 25.11.2026               |
| ---------- | ---------------------------------------------------------------------- | --------------------------------- |
| Mobiteli   | `/mobiteli/smartphone/mobiteli`, `/mobiteli/apple-smartphone/mobiteli` | 14 for both listings (104 phones) |
| Laptopi    | `/informatika/laptopi`                                                 | 8                                 |
| Televizori | `/televizori-i-audio/televizori` (includes projectors)                 | 20                                |
| Tableti    | `/informatika/tableti-i-e-citaci/tableti`                              | 3                                 |
| Slušalice  | `/mobiteli/slusalice`                                                  | 2                                 |

A full crawl was 47 pages and 422 products in 4 minutes on 25.11.2026, at one request every 5 seconds.

Extra categories, crawled only after a user adds the category to tracking. `robots.txt` allows
every URL below (checked on 2.12.2026). Since 2.12.2026 the shop often answers StoreSeeker's
client with an Imperva challenge page (403), which is not worked around, so these listings have
not been read in a full crawl; one copy of `/informatika/monitori` read on 2.12.2026 had 10 priced
products, as other listings do.

| Category       | Listing URLs                                                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Mreža          | `/informatika/mrezna-oprema/usmjerivaci`, `/informatika/mrezna-oprema/mesh`                                                            |
| Monitori       | `/informatika/monitori`                                                                                                                |
| Pametni satovi | `/mobiteli/pametni-satovi-i-narukvice/pametni-satovi`, `/informatika/apple/apple-watch`                                                |
| Konzole        | `/informatika/games-hub/igrace-konzole-i-dodaci/igrace-konzole`, `/informatika/games-hub/igrace-konzole-i-dodaci/rucne-igrace-konzole` |

### Product pages

Read on 1 December 2026. A product URL from the listing (such as
`/mobitel-samsung-galaxy-a25-6gb-128gb-crni`) is allowed. A product whose URL is under
`/catalog/product/view/` is forbidden, so it is never checked.

- Price: the `offers.price` of the JSON-LD `Product`; the price box of the product
  (`data-price-type="finalPrice"`) when the JSON-LD is missing or broken.
- Regular price: `data-price-type="oldPrice"` in the same box, only during a sale. Prices of the
  options further down (insurance, installation) are not read.
- Availability: the JSON-LD `offers.availability` (`InStock`). The cart button is disabled in the
  first HTML until the page's scripts run, so it is not read.
- EAN: `data-flix-ean` on the product description's loader script.

## Links (links.hr)

Checked on 26 November 2026; the listings were read again on 30 November 2026.

### Terms

- Purchase terms: <https://www.links.hr/hr/uvjeti-kupnje> and the shop's rules on handling
  complaints, <https://www.links.hr/hr/pravila-postupanja-trgovca>, both read in full.
- **Conclusion: allowed.** Both documents cover only the sale between the shop and a buyer:
  ordering, payment, delivery, warranty, complaints and withdrawal. They contain no clause on
  copying site content, using it on other websites, intellectual property, automated access or
  "personal use only". The footer says only "© 2026 Links.hr . Sva prava pridržana."
- The terms say that some retail prices can be personalised, and that such a price is then
  clearly marked next to it ("pojedine maloprodajne cijene mogu se personalizirati [...] ta će
  obavijest biti jasno i uočljivo istaknuta neposredno uz prikazanu cijenu"). StoreSeeker sends no
  cookies and no account, so it reads the price every visitor sees.

### robots.txt

<https://www.links.hr/robots.txt> has one group, `User-agent: *`. Rules that matter here:

- `Disallow: /search?` and `/hr/search?`: search pages. StoreSeeker searches its own database
  instead.
- `Disallow: /category/products`: the endpoint the pager buttons call to load the next page.
  StoreSeeker never requests it. It reads the server-rendered `?pagenumber=N` pages of the
  category URL instead, which are allowed.
- `Disallow` for `returnUrl` parameters, the cart, the checkout and product comparison.

### What is crawled

The listing is plain HTML (nopCommerce), so no browser is needed. It shows 64 products per page,
sold-out products included: their cart button is disabled ("Nedostupno"), and StoreSeeker stores
them as unavailable. A card shows the one-off price and, during a sale, the crossed-out regular
price. The "Cijena na <date>" line under them is the legal 30-day reference price and is not
read. The listing has no EAN. Used and display units ("RABLJENI", "IZLOŽBENI", "OPEN BOX") are
listed as products of their own.

| Category   | Listing URLs                                         | Pages on 30.11.2026       |
| ---------- | ---------------------------------------------------- | ------------------------- |
| Mobiteli   | `/hr/mobiteli-010301`                                | 4 (211 phones)            |
| Laptopi    | `/hr/laptopi-010101`                                 | 3 (167 laptops)           |
| Televizori | `/hr/televizori-020101`                              | 1 (10 TVs)                |
| Tableti    | `/hr/tableti-010401`                                 | 2 (70 tablets)            |
| Slušalice  | `/hr/audio-slusalice-020204`, `/hr/slusalice-010706` | 7 for both listings (376) |

A full crawl was 17 pages and 834 products in 86 seconds on 30.11.2026, at one request every 5
seconds.

Extra categories, crawled only after a user adds the category to tracking. `robots.txt` allows
every URL below (checked on 2.12.2026).

| Category       | Listing URLs                                             | First page on 2.12.2026      |
| -------------- | -------------------------------------------------------- | ---------------------------- |
| Mreža          | `/hr/routeri-011303`, `/hr/pojacivaci-wifi-mreze-011304` | 64 routers, more pages       |
| Monitori       | `/hr/monitori-010601`                                    | 64, more pages               |
| Pametni satovi | `/hr/pametni-satovi-060100`                              | 80 (kids' watches too), more |
| Konzole        | `/hr/igrace-konzole-011101`                              | 8, one page (consoles only)  |

`/hr/konzole-0801` is not used: it is the parent listing and also holds controllers and games.

### Product pages

Read on 1 December 2026. Product URLs (`/hr/<name>-<code>`) are allowed.

- Price: the shown price, `.price-value-<product id>`. The microdata `itemprop="price"` is the
  **regular** price (on 1.12.2026 a display iPhone 16 showed 899,99 € and had `price` 1059.99), so
  it is not read, and neither is the "Cijena na <date>" reference price.
- Regular price: `.old-price`, only during a sale.
- Availability: the cart button, disabled ("Nedostupno") when the product is sold out, as on the
  listing.
- EAN: the microdata `itemprop="gtin"`. A display unit has "LDU" there, which is not an EAN.

## Emmezeta (emmezeta.hr)

Checked on 26 November 2026; the listings were read on 30 November 2026. The shop is run by Fliba
d.o.o. Of the categories StoreSeeker covers, it sells TVs, headphones, monitors and smartwatches.

### Terms

- Terms of business: <https://www.emmezeta.hr/kontakt-i-usluge/uvjeti-poslovanja> ("usklađeno
  izdanje 27. rujna 2026."), read in full.
- **Conclusion: allowed.** The terms cover only buying from the shop: pre-contract information,
  ordering, prices, delivery, payment, withdrawal and disputes. They contain no clause on copying
  site content, using it on other websites, intellectual property, automated access or "personal
  use only". They say that product images and descriptions come from manufacturers and suppliers;
  StoreSeeker stores neither.

### robots.txt

<https://www.emmezeta.hr/robots.txt> is `User-Agent: *` with `Allow: /` and nothing else. The
listing data comes from `POST https://www.emmezeta.hr/graphql` on the same host, which it allows.

### What is crawled

The listing is a Magento PWA: the first HTML has no products, and the app fills them in from
`/graphql` after its scripts run, so the shop is read in headless Chrome. Only `www.emmezeta.hr`
is loaded; analytics, ads, the cookie banner and a tracker on a subdomain of the shop are blocked,
and the prices still appear. The browser waits for a price on a product card, then for the number
of cards to stop changing, because the app renders the list twice.

A page has 36 products. The pager has no links, so the next page is the current one plus one, as
`?p=N` (the shop ignores `?page=N`). Sold-out products are listed too ("Nije na zalihi", the cart
button is disabled) and are stored as unavailable; on 30.11.2026 that was 126 of 258 TVs. A
product without the "Odmah dostupno" label but with a cart button ships later and is available.

A card shows the regular price for everyone, and may also show one of these:

- a "Klub" price, taken off in the cart only for logged-in members of the shop's club: not read;
- a clearance price ("Rasprodaja"), which everyone pays: stored as the price, with the regular
  price as the crossed-out one.

The "Cijena na <date>" and "Najniža cijena u 30 dana" lines are legal reference prices and are not
read. The listing has no EAN.

| Category   | Listing URLs                                                                         | Pages on 30.11.2026       |
| ---------- | ------------------------------------------------------------------------------------ | ------------------------- |
| Televizori | `/multimedija/televizori/led-lcd-i-oled-tv.html`                                     | 8 (258 TVs)               |
| Slušalice  | `/multimedija/audio/slusalice.html`, `/multimedija/informatika/slusalice-za-pc.html` | 7 for both listings (211) |

A full crawl was 15 pages and 469 products in 79 seconds on 30.11.2026, at one page every 5
seconds.

Extra categories, crawled only after a user adds the category to tracking (`Allow: /`). Emmezeta
has no network category, and its console page holds only controllers, so it is not used.

| Category                                                                                        | Listing URLs                                       | First page on 2.12.2026 |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------- | ----------------------- |
| Monitori                                                                                        | `/multimedija/informatika/racunalni-monitori.html` | 6, one page             |
| Pametni satovi                                                                                  | `/multimedija/dodaci/pametni-satovi.html`          | 36, more pages          |
| A page load with the blocking above is about 110 requests and 1.8 MB from the shop's own        |
| host (measured on 26.11.2026 without a cache), mostly the app's scripts. One browser serves the |
| whole crawl, so after the first page the scripts come from its cache.                           |

### Product pages

Read on 1 December 2026. Unlike the listing, a product page is rendered on the server, so a plain
request has the prices and the cart button and no browser is needed.

- Price: the lower of the regular and the clearance price in the sidebar, as on the listing. The
  "Klub" price is not read.
- Regular price: the regular price, when a clearance price is lower.
- Availability: the sidebar's "Dodaj u košaricu" button. A sold-out product has a disabled
  "Nedostupno u Web shopu" button instead.
- EAN: the page has none.

## Switching a shop off

A shop is switched off in the database, without a code change:

```sh
npm run store:set -w @storeseeker/api -- <harveynorman|links|emmezeta> off
```

From then on its products are hidden everywhere the web app shows products (search, product pages,
deals, suggestions and the comparison with other shops), and the worker no longer crawls it.
Nothing is deleted, so `on` brings the shop back with its price history.

## Removal requests

A shop that does not want its data collected or shown can open an issue with the
[data removal request](https://github.com/HrvojeZec/WebScrapingApp/issues/new?template=data-removal.yml)
form. The shop is switched off as above within a week.
