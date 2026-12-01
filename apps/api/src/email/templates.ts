import { LIMITS } from "@storeseeker/shared";
import type { EmailMessage } from "./types";

const HOUR_MS = 60 * 60 * 1000;

// Croatian plural: 1 sat, 2-4 sata, 5-20 sati, 21 sat, 24 sata (11-14 take sati)
function hours(ms: number): string {
  const n = Math.round(ms / HOUR_MS);
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit === 1 && lastTwo !== 11) return `${n} sat`;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${n} sata`;
  return `${n} sati`;
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

type Content = { subject: string; intro: string; action: string; validity: string; ignore: string };

// Only the link comes from outside the template, and it is escaped; no user input goes in
function message(to: string, link: string, content: Content): EmailMessage {
  const text = [
    "Pozdrav,",
    "",
    content.intro,
    "",
    link,
    "",
    content.validity,
    content.ignore,
    "",
    "StoreSeeker",
  ].join("\n");
  const href = escapeHtml(link);
  const html = `<!doctype html>
<html lang="hr">
  <body style="font-family: Arial, sans-serif; color: #1f2933; line-height: 1.5">
    <p>Pozdrav,</p>
    <p>${content.intro}</p>
    <p><a href="${href}" style="display: inline-block; padding: 10px 18px; background: #1f6f5c; color: #ffffff; text-decoration: none; border-radius: 6px">${content.action}</a></p>
    <p style="font-size: 13px">Ako gumb ne radi, kopiraj ovu adresu u preglednik:<br><a href="${href}">${href}</a></p>
    <p>${content.validity} ${content.ignore}</p>
    <p>StoreSeeker</p>
  </body>
</html>`;
  return { to, subject: content.subject, text, html };
}

export function verifyEmailMessage(to: string, link: string): EmailMessage {
  return message(to, link, {
    subject: "Potvrdi e-mail adresu za StoreSeeker",
    intro: "potvrdi svoju e-mail adresu za StoreSeeker otvaranjem ove poveznice:",
    action: "Potvrdi adresu",
    validity: `Poveznica vrijedi ${hours(LIMITS.verifyTokenTtlMs)}.`,
    ignore: "Ako ovaj račun nije tvoj, zanemari ovu poruku.",
  });
}

export function resetPasswordMessage(to: string, link: string): EmailMessage {
  return message(to, link, {
    subject: "Nova lozinka za StoreSeeker",
    intro: "zatražena je nova lozinka za tvoj račun na StoreSeekeru. Postavi je na ovoj poveznici:",
    action: "Postavi novu lozinku",
    validity: `Poveznica vrijedi ${hours(LIMITS.resetTokenTtlMs)} i radi samo jednom.`,
    ignore: "Ako to nije bio tvoj zahtjev, zanemari ovu poruku. Lozinka ostaje ista.",
  });
}
