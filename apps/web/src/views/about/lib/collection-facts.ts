import {
  BOT_TOKEN,
  CATEGORY_CATALOG,
  CATEGORY_SLUGS,
  REPOSITORY_URL,
  type CategorySlug,
} from "@storeseeker/shared";
import { formatList } from "@/shared/lib/format";
import { pluralHr, type PluralForms } from "@/shared/lib/plural";

const SECOND_MS = 1_000;
const MINUTE_MS = 60_000;

// "svake sekunde", "svake 2 sekunde", "svakih 5 sekundi"
const EVERY_FORMS: PluralForms = { one: "svake", few: "svake", other: "svakih" };
const SECOND_FORMS: PluralForms = { one: "sekunde", few: "sekunde", other: "sekundi" };
// Genitive after "unutar": "unutar minute", "unutar 2 minute", "unutar 30 minuta"
const MINUTE_FORMS: PluralForms = { one: "minute", few: "minute", other: "minuta" };

/** `5000` → `"najviše jednu stranicu svakih 5 sekundi po trgovini"` */
export function requestIntervalText(ms: number): string {
  const seconds = Math.round(ms / SECOND_MS);
  const count = seconds === 1 ? "" : `${seconds} `;
  return `najviše jednu stranicu ${pluralHr(seconds, EVERY_FORMS)} ${count}${pluralHr(seconds, SECOND_FORMS)} po trgovini`;
}

/** `1800000` → `"unutar 30 minuta"` */
export function refreshCooldownText(ms: number): string {
  const minutes = Math.round(ms / MINUTE_MS);
  const count = minutes === 1 ? "" : `${minutes} `;
  return `unutar ${count}${pluralHr(minutes, MINUTE_FORMS)}`;
}

/** `3` → `"najviše 3 puta na sat"`, `1` → `"najviše jednom na sat"` */
export function refreshesPerHourText(count: number): string {
  return count === 1 ? "najviše jednom na sat" : `najviše ${count} puta na sat`;
}

/** The bot's User-Agent as a shop sees it, without the version that changes with each release. */
export function botUserAgentText(): string {
  return `${BOT_TOKEN} (+${REPOSITORY_URL})`;
}

// "1 dan", "7 dana"
const DAY_FORMS: PluralForms = { one: "dan", few: "dana", other: "dana" };

/** `LIMITS.linkProductStaleDays` → how a pasted product page is read and how long it is listed */
export function linkedProductsText(staleDays: number): string {
  return `Stranicu proizvoda koju prijavljeni korisnik zalijepi na listu želja otvara odmah, uz ista pravila, a poslije je provjerava kao i ostale proizvode s lista želja. Takav proizvod, dok nije ni u jednoj kategoriji koju obilazi, ostaje u pretrazi ${staleDays} ${pluralHr(staleDays, DAY_FORMS)} od zadnje potvrđene cijene, a cijenu mu potvrđuje i provjera lista želja. Na listi želja i svojoj stranici je uvijek.`;
}

const lowerLabels = (slugs: CategorySlug[]) =>
  formatList(slugs.map((slug) => CATEGORY_CATALOG[slug].label.toLocaleLowerCase("hr")));

/** Which categories the bot always crawls and which only once a signed-in user adds them. */
export function categoryCatalogText(): string {
  const core = CATEGORY_SLUGS.filter((slug) => CATEGORY_CATALOG[slug].core);
  const extras = CATEGORY_SLUGS.filter((slug) => !CATEGORY_CATALOG[slug].core);
  return `Uvijek obilazi kategorije ${lowerLabels(core)}. Kategorije ${lowerLabels(extras)} obilazi tek kad ih prijavljeni korisnik doda u praćenje, a od tada za sve korisnike.`;
}
