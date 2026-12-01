export const WISHLIST_BUTTON_TEXT = {
  add: "Dodaj na listu želja",
  remove: "Makni s liste želja",
} as const;

export const WISHLIST_NOTICES = {
  addFailed: "Proizvod nije dodan na listu želja.",
  removeFailed: "Proizvod nije maknut s liste želja.",
} as const;

/** Every add and remove of a heart, so a refetch waits until the last click has its answer. */
export const TOGGLE_WISHLIST_KEY = ["wishlist", "toggle"] as const;
