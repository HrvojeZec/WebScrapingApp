import type { CheerioAPI } from "cheerio";

/** Whitespace collapsed to one space; null for an empty text. */
export function cleanText(text: string | undefined): string | null {
  const clean = text?.replace(/\s+/g, " ").trim();
  return clean ? clean : null;
}

/** The page's Open Graph value, e.g. "og:title". */
export function openGraph($: CheerioAPI, property: string): string | null {
  return cleanText($(`meta[property='${property}']`).first().attr("content"));
}

/** og:image as an absolute http(s) URL, or null. */
export function openGraphImage($: CheerioAPI, pageUrl: string): string | null {
  const href = openGraph($, "og:image");
  if (!href) return null;
  try {
    const url = new URL(href, pageUrl);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
