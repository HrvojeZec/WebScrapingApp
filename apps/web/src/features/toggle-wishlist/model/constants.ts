/** One name whatever the state: aria-pressed says whether the product is saved. */
export const WISHLIST_BUTTON_TEXT = {
  label: (title: string) => `Spremi na listu želja: ${title}`,
} as const;

export const WISHLIST_NOTICES = {
  addFailed: "Proizvod nije dodan na listu želja.",
  removeFailed: "Proizvod nije maknut s liste želja.",
} as const;

/** Under `WISHLIST_WRITE_KEY`, so a refetch waits for the last write to the list. */
export const TOGGLE_WISHLIST_KEY = ["wishlist", "toggle"] as const;
