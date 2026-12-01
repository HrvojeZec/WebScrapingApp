import { LIMITS } from "@storeseeker/shared";
import { escapeHtml } from "./escape-html";
import type { EmailMessage } from "./types";

const HOUR_MS = 60 * 60 * 1000;
const CENTS_PER_EURO = 100;
const priceFormat = new Intl.NumberFormat("hr-HR", { style: "currency", currency: "EUR" });

// Croatian plural: 1 sat, 2-4 sata, 5-20 sati, 21 sat, 24 sata (11-14 take the third form)
function plural(n: number, one: string, few: string, many: string): string {
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit === 1 && lastTwo !== 11) return `${n} ${one}`;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${n} ${few}`;
  return `${n} ${many}`;
}

const hours = (ms: number) => plural(Math.round(ms / HOUR_MS), "sat", "sata", "sati");

/** `103999` → `1.039,99 €`, as the web shows it */
const formatPrice = (cents: number) => priceFormat.format(cents / CENTS_PER_EURO);

const BODY_STYLE =
  "font-family: Arial, sans-serif; color: #1f2933; background-color: #ffffff; line-height: 1.5";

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
  <body style="${BODY_STYLE}">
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

/** One dropped product of a digest; `link` opens the product on the web. */
export type DigestItem = {
  title: string;
  storeName: string;
  previousPriceCents: number;
  priceCents: number;
  link: string;
};

const DIGEST_INTRO = "pale su cijene proizvoda s tvoje liste želja:";
const DIGEST_BELL = "Sve obavijesti su i u zvoncu na StoreSeekeru.";
const DIGEST_OFF = "Ove e-mailove isključuješ na stranici svog računa:";

/**
 * Subject "Pale su cijene na tvojoj listi želja"; at most LIMITS.digestItemsMax items, then
 * "i još N". The subject never holds a title: titles are shop text, and only the html escapes them.
 */
export function priceDropDigestMessage(
  to: string,
  items: DigestItem[],
  accountLink: string,
): EmailMessage {
  const listed = items.slice(0, LIMITS.digestItemsMax);
  const rest = items.length - listed.length;
  const more = rest > 0 ? `i još ${plural(rest, "proizvod", "proizvoda", "proizvoda")}.` : null;

  const text = [
    "Pozdrav,",
    "",
    DIGEST_INTRO,
    "",
    ...listed.flatMap((item) => [
      `- ${item.title} (${item.storeName}): ${formatPrice(item.previousPriceCents)} → ${formatPrice(item.priceCents)}`,
      `  ${item.link}`,
    ]),
    ...(more ? ["", more] : []),
    "",
    DIGEST_BELL,
    `${DIGEST_OFF} ${accountLink}`,
    "",
    "StoreSeeker",
  ].join("\n");

  const rows = listed
    .map(
      (item) => `      <li style="margin-bottom: 12px">
        <a href="${escapeHtml(item.link)}" style="color: #1f6f5c; font-weight: bold">${escapeHtml(item.title)}</a><br>
        <span style="font-size: 13px">${escapeHtml(item.storeName)}</span><br>
        <s style="color: #7b8794">${formatPrice(item.previousPriceCents)}</s> <strong>${formatPrice(item.priceCents)}</strong>
      </li>`,
    )
    .join("\n");
  const account = escapeHtml(accountLink);
  const html = `<!doctype html>
<html lang="hr">
  <body style="${BODY_STYLE}">
    <p>Pozdrav,</p>
    <p>${DIGEST_INTRO}</p>
    <ul style="padding-left: 18px">
${rows}
    </ul>
${more ? `    <p>${more}</p>\n` : ""}    <p>${DIGEST_BELL}</p>
    <p style="font-size: 13px">${DIGEST_OFF} <a href="${account}">${account}</a></p>
    <p>StoreSeeker</p>
  </body>
</html>`;
  return { to, subject: "Pale su cijene na tvojoj listi želja", text, html };
}
