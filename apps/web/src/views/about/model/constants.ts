import { LIMITS, REPOSITORY_URL } from "@storeseeker/shared";

/** The issue form a shop fills in to have its data removed (.github/ISSUE_TEMPLATE) */
export const REMOVAL_REQUEST_URL = `${REPOSITORY_URL}/issues/new?template=data-removal.yml`;
/** Each shop's terms and robots.txt rules, as checked before its scraper was added */
export const DATA_SOURCES_DOC_URL = `${REPOSITORY_URL}/blob/develop/docs/data-sources.md`;

export const ABOUT_TEXT = {
  title: "Kako prikupljamo podatke",
  lead: "StoreSeeker čita javne popise proizvoda u hrvatskim web trgovinama kako bi uspoređivao cijene i pamtio njihovu povijest. Prije nego što dodamo trgovinu, pročitamo njezine uvjete korištenja i robots.txt. Trgovinu čiji uvjeti to zabranjuju ili nisu jasni ne dodajemo.",
  sourcesHeading: "Odakle su podaci",
  sourcesText: "Cijene dolaze s javnih stranica kategorija i proizvoda ovih trgovina:",
  newTab: "(otvara se u novoj kartici)",
  botHeading: "Tko ih prikuplja",
  botText:
    "Stranice čita naš bot, koji se trgovini predstavlja svojim imenom i poveznicom na ovaj projekt. Ne glumi preglednik posjetitelja i ne zaobilazi blokade:",
  rulesHeading: "Pravila koja bot poštuje",
  rulesRobots:
    "Prije svake stranice provjerava smije li je otvoriti po robots.txt trgovine, koji ponovo čita jednom dnevno.",
  rulesSearch: "Nikad ne otvara stranice pretrage trgovina. Pretraga radi nad našom bazom.",
  rulesSchedule: `Kategorije obilazi dvaput dnevno, ujutro i navečer, s jednog kućnog računala. Sat kasnije otvara stranice proizvoda s lista želja, najviše ${LIMITS.priceCheckProductsMax} po provjeri, a prvo one koje najdulje nije provjerio. Proizvod s više lista otvara samo jednom.`,
  rulesTrack:
    "Dodavanje kategorije odmah stavlja njezin prvi obilazak u red, uz ista pravila kao i svaki drugi.",
  rulesInterval: "Učitava",
  rulesBrowser:
    "Trgovinu koja cijene prikazuje tek preko JavaScripta otvara u pregledniku bez prozora. On učitava i skripte same stranice, ali ne i slike, fontove ni tuđe servise (analitiku, oglase, chat).",
  rulesRefresh:
    "Na zahtjev korisnika ponovo obilazi kategoriju, osim kad ju je već uspješno obišao u svim trgovinama",
  rulesRefreshLimit: "S jedne IP adrese to se može zatražiti",
  rulesBlocked:
    "Kad trgovina javi da je preopterećena, bot pričeka. Kad blokira zahtjev, ne pokušava je zaobići.",
  storedHeading: "Što spremamo, a što ne",
  storedText:
    "Spremamo samo naziv proizvoda, cijenu, prekriženu cijenu, poveznicu na proizvod, poveznicu na sliku, dostupnost i EAN kad ga prikazuje popis ili stranica proizvoda.",
  notStoredImages: "Slike ne kopiramo: prikazujemo ih s poslužitelja trgovine.",
  notStoredDescriptions: "Opise proizvoda ne spremamo.",
  notStoredPrices:
    "Klupske cijene, cijene na rate i cijene samo u poslovnici ne čitamo. Prikazujemo cijenu koju online plaća svaki kupac.",
  notAffiliatedHeading: "Nije povezano s trgovinama",
  notAffiliatedText:
    "StoreSeeker je demo projekt otvorenog koda. Nije povezan s trgovinama čije cijene prikazuje i nema dogovor ni s jednom od njih. Cijene mogu kasniti za cijenama u trgovini, pa cijenu prije kupnje provjeri u trgovini.",
  removalHeading: "Zahtjev za uklanjanje",
  removalText:
    "Ako trgovina ne želi da prikazujemo njezine podatke, može to zatražiti na GitHubu. Trgovinu tada isključujemo bez promjene koda: njezini proizvodi odmah nestaju sa svih stranica i bot je prestaje obilaziti. Zahtjev rješavamo u roku od tjedan dana.",
  removalLink: "Pošalji zahtjev za uklanjanje",
  docsText: "Zaključci o uvjetima i robots.txt svake trgovine su u dokumentu",
  docsLink: "Data sources na GitHubu",
} as const;
