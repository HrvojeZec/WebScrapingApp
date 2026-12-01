import { formatPrice } from "@/shared/lib/format";

export const WISHLIST_TEXT = {
  documentTitle: "Lista želja",
  title: "Lista želja",
  lead: "Spremljeni proizvodi i kako im se cijena promijenila od spremanja.",
  counter: "Spremljeno proizvoda",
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

/** Placeholder rows while the list loads */
export const SKELETON_ROWS = 3;
