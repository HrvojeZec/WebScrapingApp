import { countText, PRODUCT_FORMS, pluralHr, type PluralForms } from "@/shared/lib/plural";

const HOUR_MS = 3_600_000;
const HOURS_PER_DAY = 24;
const DAY_MS = HOURS_PER_DAY * HOUR_MS;

const DAY_FORMS: PluralForms = { one: "dan", few: "dana", other: "dana" };
const HOUR_FORMS: PluralForms = { one: "sat", few: "sata", other: "sati" };

const days = (ms: number) => {
  const count = Math.round(ms / DAY_MS);
  return `${count} ${pluralHr(count, DAY_FORMS)}`;
};
const hours = (ms: number) => {
  const count = Math.round(ms / HOUR_MS);
  return `${count} ${pluralHr(count, HOUR_FORMS)}`;
};

/** `LIMITS.sessionTtlMs` → the sentence about the session and CSRF cookies the API sets together */
export function sessionCookieText(ttlMs: number): string {
  return `Dva kolačića za prijavu vrijede ${days(ttlMs)}: sesija, nedostupna skriptama, i token zaštite od lažnih zahtjeva.`;
}

/** `24 h`, `1 h` → `"Poveznica za potvrdu adrese vrijedi 24 sata, a za novu lozinku 1 sat."` */
export function linkLifetimeText(verifyMs: number, resetMs: number): string {
  return `Poveznica za potvrdu adrese vrijedi ${hours(verifyMs)}, a za novu lozinku ${hours(resetMs)}.`;
}

/** `20` → `"Na listi želja može biti najviše 20 proizvoda."` */
export function wishlistLimitText(max: number): string {
  return `Na listi želja može biti najviše ${countText(max, PRODUCT_FORMS)}.`;
}

/** `LIMITS.jobTtlDays` → what a pasted link leaves in the database and when it is deleted */
export function linkJobsKeptText(ttlDays: number): string {
  return `Poveznice koje zalijepiš pod Po poveznici: poveznicu, je li dohvat uspio i zašto nije. Brišu se nakon ${ttlDays} ${pluralHr(ttlDays, DAY_FORMS)}. Proizvod s te stranice ulazi u zajednički katalog koji vide svi, bez veze s tvojim računom, i ostaje u njemu i kad obrišeš račun.`;
}

/** `LIMITS.notificationTtlDays` → what a notification holds and when the database deletes it */
export function notificationsKeptText(ttlDays: number): string {
  return `Obavijesti o padu cijene: proizvod, staru i novu cijenu, ciljnu cijenu u tom trenutku i je li pročitana. Brišu se nakon ${ttlDays} ${pluralHr(ttlDays, DAY_FORMS)}.`;
}
