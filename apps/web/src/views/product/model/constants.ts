import { formatDate } from "@/shared/lib/format";

export const PRODUCT_TEXT = {
  unchangedSince: (since: string) =>
    `Cijena se nije mijenjala otkad je pratimo (od ${formatDate(since)}). Graf se pojavi nakon prve promjene.`,
  historyHeading: "Povijest cijene",
  /** Under the chart heading; the window is LIMITS.historyDaysDefault */
  historyWindow: (days: number) => `Zadnjih ${days} dana, sa svakom promjenom cijene`,
  cheapest: "Najniža cijena",
  notFoundTitle: "Ovaj proizvod ne postoji ili je uklonjen",
  notFoundText:
    "Poveznica je možda zastarjela ili ga trgovina više ne prodaje. Potraži ga u pretrazi.",
  toSearch: "Na pretragu",
} as const;
