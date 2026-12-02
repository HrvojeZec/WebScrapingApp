/** Starts with the wishlist's write key, so a refetch waits for the hearts' writes too. */
export const ADD_PRODUCT_LINK_KEY = ["wishlist", "link"] as const;
export const DISMISS_LINK_KEY = ["wishlist-links", "dismiss"] as const;

export const PRODUCT_LINK_TEXT = {
  label: "Poveznica proizvoda",
  // The shops in the genitive, as in PRODUCT_LINK_MESSAGE from shared
  description:
    "Zalijepi poveznicu stranice proizvoda iz Linksa, Harvey Normana ili Emmezete. Pratimo ga kao i ostale proizvode s liste.",
  placeholder: "https://www.links.hr/hr/…",
  submit: "Prati",
  added: "Proizvod je na listi želja.",
  queued: "Poveznica je dodana. Proizvod se pojavljuje ispod kad ga radnik dohvati.",
} as const;
