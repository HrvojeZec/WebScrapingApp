import { LIMITS } from "@storeseeker/shared";

export const AUTH_TEXT = {
  loginTitle: "Prijava",
  loginLead: "Prijavi se da spremaš proizvode na listu želja.",
  loginSubmit: "Prijavi se",
  toRegister: "Nemaš račun?",
  toRegisterLink: "Registriraj se",
  registerTitle: "Registracija",
  registerLead: "Za račun trebaju samo e-mail adresa i lozinka.",
  registerSubmit: "Otvori račun",
  toLogin: "Već imaš račun?",
  toLoginLink: "Prijavi se",
  email: "E-mail adresa",
  password: "Lozinka",
  passwordRule: `Barem ${LIMITS.passwordMinLength} znakova.`,
  showPassword: "Prikaži lozinku",
  login: "Prijava",
  accountMenu: "Račun",
  logout: "Odjava",
} as const;

export const AUTH_NOTICES = {
  registered: "Račun je otvoren. Poslali smo ti e-mail za potvrdu adrese.",
  loggedOut: "Odjavljen si.",
  logoutFailed: "Odjava nije uspjela.",
} as const;
