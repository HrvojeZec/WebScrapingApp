export const EMAIL_ALERTS_TEXT = {
  label: "Obavijesti e-mailom",
  description: "Jedan e-mail nakon provjere cijena kad padne cijena proizvoda s liste želja.",
  unverified: "Stižu tek kad potvrdiš adresu.",
} as const;

export const EMAIL_ALERTS_NOTICES = {
  failed: "Postavka nije spremljena.",
} as const;

/** One queue: a quick off and on reach the API in the order they were clicked. */
export const EMAIL_ALERTS_WRITE_SCOPE = { id: "email-alerts" } as const;
