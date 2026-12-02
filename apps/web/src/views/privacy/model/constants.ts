import { REPOSITORY_URL } from "@storeseeker/shared";

/** Privacy questions go to the issue tracker, the same place as data removal requests. */
export const PRIVACY_CONTACT_URL = `${REPOSITORY_URL}/issues`;

// Every claim here must match the API's code; numbers come from LIMITS through lib/privacy-facts
export const PRIVACY_TEXT = {
  title: "Privatnost",
  lead: "Što StoreSeeker sprema o tvom računu, što ne sprema i kako sve obrisati.",
  demoNote:
    "StoreSeeker je lokalni demo projekt otvorenog koda, a ne javna usluga. Podatke drži onaj tko ga pokrene, u svojoj bazi; autor projekta ih ne vidi.",
  storedHeading: "Što spremamo",
  storedEmail:
    "E-mail adresu računa, vrijeme kad je potvrđena i jesu li uključene obavijesti e-mailom.",
  storedPassword: "Lozinku samo kao bcrypt hash. Samu lozinku nigdje ne spremamo ni ne zapisujemo.",
  storedWishlist:
    "Listu želja: proizvode, datum dodavanja, je li proizvod dodan srcem ili poveznicom, ciljnu cijenu, cijenu u trenutku spremanja i cijenu iz zadnje obavijesti.",
  storedCategories:
    "Kad dodaš kategoriju koju još nitko ne prati, uz nju pamtimo tvoj račun i vrijeme dodavanja.",
  storedLinks:
    "Jednokratne poveznice iz e-maila samo kao hash, dok ne isteknu ili se ne iskoriste.",
  storedNothingElse: "Ime, adresu stanovanja ni broj telefona ne tražimo.",
  notStoredHeading: "Što ne spremamo",
  notStoredIp:
    "IP adrese se ne zapisuju u log. Limiti pokušaja ih drže samo u memoriji poslužitelja i zaborave ih kad prozor limita istekne.",
  notStoredLog:
    "Log poslužitelja bilježi metodu, putanju i status zahtjeva te id računa kod registracije, nove lozinke i brisanja, ali nikad adresu ni lozinku.",
  notStoredTracking: "Nema analitike, oglasa ni skripti i fontova s tuđih poslužitelja.",
  notStoredImages:
    "Jedina iznimka su slike proizvoda: učitavaju se izravno iz trgovina, pa trgovina vidi tvoju IP adresu kao kod svake slike na webu.",
  cookiesHeading: "Kolačići i preglednik",
  cookiesNone: "Gost ne dobiva nijedan kolačić.",
  cookiesRecent:
    "Nedavne pretrage pamti samo tvoj preglednik (localStorage) i one nikad ne odlaze na poslužitelj.",
  emailHeading: "E-mail",
  emailWhat:
    "Šaljemo poruke o računu (potvrdu adrese i poveznicu za novu lozinku) i, dok su na stranici računa uključene obavijesti e-mailom, jedan sažetak nakon provjere liste želja kad padne cijena. Sažetak ide samo na potvrđenu adresu.",
  emailHow:
    "Kad je na poslužitelju postavljen Gmail, poruke idu preko Googlea. Inače se poruka ispiše u log poslužitelja, bez adrese, i e-mail se ne šalje.",
  deleteHeading: "Brisanje",
  deleteText:
    "Račun brišeš na stranici računa, uz lozinku. Brisanje je odmah i obuhvaća sve: račun, listu želja, obavijesti, zalijepljene poveznice proizvoda i poveznice iz e-maila. Kategorije koje si dodao ostaju u praćenju, ali bez veze s tvojim računom. Nakon toga si odjavljen.",
  deleteLink: "Na stranicu računa",
  contactHeading: "Kontakt",
  contactText:
    "Pitanja o privatnosti postavi kao GitHub issue u repozitoriju projekta. U issue ne upisuj svoju e-mail adresu: issuei su javni.",
  contactLink: "Otvori issue na GitHubu",
  newTab: "(otvara se u novoj kartici)",
} as const;
