import type { JobStatus } from "@storeseeker/shared";

export const TRACK_TEXT = {
  button: "Dodaj u praćenje",
  buttonFor: (label: string) => `Dodaj u praćenje: ${label}`,
  alreadyTracked: "Kategorija se već prati.",
  workerOffline:
    "Kategorija je dodana. Prvi obilazak čeka u redu i krenut će kad se radnik pokrene.",
  queued: "Kategorija je dodana. Prvi obilazak kreće čim dođe na red.",
  offerOne: (label: string) => `Kategoriju „${label}“ još ne pratimo.`,
  offerMany: "Ove kategorije još ne pratimo.",
  offerNote: "Dodana kategorija se prati za sve korisnike i obilazi se uz ostale.",
} as const;

/** What the first crawl of a just added category says once it is no longer queued. */
export const TRACK_JOB_TEXT: Record<Exclude<JobStatus, "queued">, string> = {
  running: "Obilazim trgovine. Proizvodi se pojavljuju kad obilazak završi.",
  succeeded: "Kategorija se prati i proizvodi su spremljeni.",
  partial:
    "Kategorija se prati, ali dio trgovina nije obiđen. Obići će ih sljedeći redovni obilazak.",
  failed:
    "Kategorija se prati, ali prvi obilazak nije uspio. Ponovit će se u sljedećem redovnom obilasku.",
};
