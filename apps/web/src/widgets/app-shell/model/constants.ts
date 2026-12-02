import { pluralHr, type PluralForms } from "@/shared/lib/plural";

export const SHELL_TEXT = {
  skipToContent: "Preskoči na sadržaj",
  homeLink: "StoreSeeker, početna stranica",
  demoBanner: "Demo podaci: izmišljene trgovine i cijene.",
} as const;

export const WISHLIST_LINK_TEXT = {
  label: "Lista želja",
  /**
   * Read by screen readers before the number, which is shown alone. A dash, not a comma: the hidden
   * text is its own box, so the accessible name gets a space before it
   */
  countPrefix: "– spremljeno proizvoda:",
} as const;

export const FOOTER_TEXT = {
  about:
    "StoreSeeker pretražuje proizvode iz hrvatskih web trgovina, pamti povijest njihovih cijena i provjerava jesu li sniženja stvarna. Demo projekt otvorenog koda.",
  dataHeading: "Odakle su podaci",
  data: "Cijene prikuplja radnik koji po rasporedu obilazi kategorije trgovina, pa mogu kasniti za cijenama u trgovini. Prije kupnje provjeri cijenu u trgovini.",
  notAffiliated: "Nije povezano s trgovinama čije cijene prikazuje.",
  aboutLink: "Kako prikupljamo podatke",
  privacyLink: "Privatnost",
  sourceCode: "Izvorni kod na GitHubu",
} as const;

const UNREAD_FORMS: PluralForms = { one: "nepročitana", few: "nepročitane", other: "nepročitanih" };

export const NOTIFICATION_BELL_TEXT = {
  /** The exact count, though the badge stops at "9+" */
  label: (unread: number) =>
    unread > 0 ? `Obavijesti, ${unread} ${pluralHr(unread, UNREAD_FORMS)}` : "Obavijesti",
  title: "Obavijesti",
  markAll: "Označi sve kao pročitano",
  empty: "Još nema obavijesti. Javit ćemo ti kad padne cijena proizvoda s liste želja.",
  failed: "Obavijesti se trenutno ne mogu učitati.",
  loading: "Učitavam obavijesti",
  unread: "Nepročitano",
} as const;

/** Space the open list keeps from the edges of a phone screen, in px */
export const BELL_POPOVER_EDGE_PX = 8;
/** Placeholder rows while the list loads */
export const BELL_SKELETON_ROWS = 2;
