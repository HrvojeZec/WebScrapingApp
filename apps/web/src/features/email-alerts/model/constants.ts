export const EMAIL_ALERTS_TEXT = {
  label: "Obavijesti e-mailom",
  description: "Jedan e-mail nakon provjere cijena kad padne cijena proizvoda s liste želja.",
  unverified: "Stižu tek kad potvrdiš adresu.",
} as const;

export const EMAIL_ALERTS_NOTICES = {
  failed: "Postavka nije spremljena.",
} as const;

/** The key of the setting's write; while one is pending, the switch takes no new change. */
export const EMAIL_ALERTS_WRITE_KEY = ["user", "preferences"] as const;
