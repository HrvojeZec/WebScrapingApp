import type { ApiErrorCode } from "@storeseeker/shared";
import { WISHLIST_TAB } from "@/shared/constants/routes";
import { formatPrice } from "@/shared/lib/format";

export const WISHLIST_TEXT = {
  documentTitle: "Lista želja",
  title: "Lista želja",
  lead: "Spremljeni proizvodi i kako im se cijena promijenila od spremanja.",
  counter: "Zauzeto mjesta na listi",
  tabSaved: (count: number) => `Spremljeno (${count})`,
  tabLinks: (count: number) => `Po poveznici (${count})`,
  emptySavedTitle: "Nema spremljenih proizvoda",
  emptyLinks:
    "Proizvodi koje dodaš poveznicom pojavit će se ovdje, s poviješću cijene i ciljnom cijenom.",
  pendingLabel: "Poveznice na čekanju",
  full: "Lista je puna. Makni proizvod da dodaš novi.",
  added: (cents: number) => `Dodano po ${formatPrice(cents)}`,
  targetReached: "Ciljna cijena dosegnuta",
  unavailable: "Nedostupno",
  remove: "Makni",
  removeContext: (title: string) => ` s liste želja: ${title}`,
  emptyTitle: "Lista želja je prazna",
  emptyText:
    "Srcem na kartici proizvoda spremiš ga ovdje, pa vidiš kako mu se cijena mijenja i postaviš ciljnu cijenu.",
  emptyAction: "Pretraži proizvode",
} as const;

/** The saved tab has no value in the URL; `ROUTES.wishlistLinks` opens the other one */
export const WISHLIST_TABS = { saved: "spremljeno", links: WISHLIST_TAB.links } as const;

/** Placeholder rows while the list loads */
export const SKELETON_ROWS = 3;

/** The row of a pasted link the worker has not turned into a wishlist item yet. */
export const PENDING_LINK_TEXT = {
  queued: (position: number) => `U redu, ${position}.`,
  workerOffline: "Radnik nije pokrenut, dohvat čeka u redu.",
  running: "Dohvaćam proizvod…",
  failed: "Dohvat nije uspio. Makni poveznicu i pokušaj ponovo.",
  failures: {
    robots_forbidden: "Trgovina ne dopušta botovima da otvore ovu stranicu, pa je ne pratimo.",
    not_found: "Trgovina javlja da ova stranica ne postoji.",
    not_a_product: "Na ovoj stranici nismo našli proizvod s cijenom.",
    shop_unavailable: "Trgovina nije odgovorila. Pokušaj ponovo kasnije.",
    wishlist_full: "Lista želja je bila puna kad je poveznica došla na red.",
    no_shops: "Ta trgovina je trenutno isključena.",
  } as Partial<Record<ApiErrorCode, string>>,
  remove: "Makni",
  removeContext: (url: string) => ` poveznicu: ${url}`,
} as const;
