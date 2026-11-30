import { toSearchText } from "@storeseeker/shared";

/** Least share of common title words for "similar" (decision 8 of plan D). */
export const SIMILARITY_MIN = 0.5;
/** How many products of the same brand and category are ranked for "similar". */
export const SIMILAR_CANDIDATES_MAX = 200;

const COLOR_STEMS: Record<string, string> = {
  crn: "black",
  bijel: "white",
  plav: "blue",
  zelen: "green",
  siv: "grey",
  srebrn: "silver",
  zlatn: "gold",
  roz: "pink",
  ljubicast: "purple",
  crven: "red",
  smed: "brown",
  zut: "yellow",
  narancast: "orange",
};

/** Colour words of every gender, and the English names shops use, to one English name. */
export const COLOR_ALIASES: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(COLOR_STEMS).flatMap(([stem, name]) =>
      ["i", "a", "o", "e"].map((ending) => [stem + ending, name]),
    ),
  ),
  bez: "beige",
  midnight: "black",
  gray: "grey",
};

/** Words that name the kind of product, not the product. */
export const TITLE_STOPWORDS = new Set([
  "mobitel",
  "pametni",
  "telefon",
  "smartphone",
  "bezicne",
  "bezicni",
  "naglavne",
  "slusalice",
  "gaming",
  "laptop",
  "televizor",
  "tv",
  "tablet",
  "artikl",
]);

// Specs one shop puts in the title and another leaves out; they say nothing the model does not
const SPEC_WORDS = new Set([
  "smart",
  "4k",
  "8k",
  "uhd",
  "fhd",
  "hd",
  "led",
  "qled",
  "oled",
  "dled",
  "usb",
  "lan",
  "wifi",
  "bt",
  "hdmi",
  "vrr",
  "ai",
  "webos",
  "vidaa",
  "ambilight",
  "dolby",
  "atmos",
]);

/** Model names that say the brand when the title does not. */
export const MODEL_BRANDS: Record<string, string> = {
  iphone: "apple",
  ipad: "apple",
  macbook: "apple",
  airpods: "apple",
  galaxy: "samsung",
  redmi: "xiaomi",
  pixel: "google",
};

// Kept as words, so a used or display unit is never "the same" as a new one
const CONDITION_WORDS = new Set(["rabljeni", "izlozbeni", "openbox"]);

const INCH = String.raw`(?:"|''|”|“|″)`;
// Phone screens are under 8"; a laptop or tablet size tells its models apart (13,6" and 15,3")
const PHONE_SCREEN_MAX_INCH = 8;

type Replacement = string | ((match: string, ...groups: string[]) => string);

function screenSize(_match: string, whole: string, fraction: string): string {
  const inches = Number(`${whole}.${fraction}`);
  return inches < PHONE_SCREEN_MAX_INCH ? " " : ` ${whole}.${fraction} `;
}

const SPEC_PATTERNS: [RegExp, Replacement][] = [
  [/\bopen\s+box\b/g, " openbox "],
  [/\benergetski razred [a-g]\b/g, " "],
  [/\bdvb-[a-z0-9/]+/g, " "],
  [new RegExp(String.raw`\b(\d+)[.,](\d+)\s*${INCH}`, "g"), screenSize],
  // A whole size names the TV or tablet model (43" and 55")
  [new RegExp(String.raw`\b(\d+)\s*${INCH}`, "g"), " $1 "],
  [/\b\d+\s*cm\b/g, " "],
  [/\b\d+\s*hz\b/g, " "],
  [/\bandroid(?:\s+\d+)?\b/g, " "],
  [/\bios(?:\s+\d+)?\b/g, " "],
  [/\bgoogle(?=\s*(?:smart\s*)?tv\b)/g, " "],
  [/\bgoogletv\b/g, " "],
  [/\b(?:ultra|full)\s*hd\b/g, " "],
  [/\b(?:s?qd-?)?mini\s*led\b/g, " "],
  [/\bneo\s*qled\b/g, " "],
  [/\bneoqled\b/g, " "],
  [/\btitan\s*os\b/g, " "],
  [/\btizen(?:\s*os)?\b/g, " "],
  // "6/128 GB", "6GB/128GB" and "8GB+256GB" are RAM and storage. The number must start a word,
  // or "S23+ 8GB" would read as 23 GB and 8 GB
  [/(?<![a-z0-9])(\d+)\s*(?:gb)?\s*[/+]\s*(\d+)\s*(gb|tb)\b/g, " $1gb $2$3 "],
  [/(\d+)\s*(gb|tb)\b/g, "$1$2"],
  [/([a-z0-9])\+/g, "$1plus"],
  [/([a-z0-9])-(?=[a-z0-9])/g, "$1"],
];

/** The words of a title that tell one product from another, in title order. */
export function titleTokens(title: string): string[] {
  let text = toSearchText(title);
  for (const [pattern, replacement] of SPEC_PATTERNS) {
    text =
      typeof replacement === "string"
        ? text.replace(pattern, replacement)
        : text.replace(pattern, replacement);
  }

  const tokens: string[] = [];
  for (const raw of text.split(/[^\p{L}\p{N}.]+/u)) {
    const word = raw.replace(/^\.+|\.+$/g, "");
    if (!word || TITLE_STOPWORDS.has(word) || SPEC_WORDS.has(word)) continue;
    tokens.push(COLOR_ALIASES[word] ?? word);
  }
  for (const word of [...tokens]) {
    const brand = MODEL_BRANDS[word];
    if (brand) tokens.push(brand);
  }
  return [...new Set(tokens)];
}

function brandOf(tokens: string[]): string | null {
  const implied = tokens.find((word) => MODEL_BRANDS[word]);
  if (implied) return MODEL_BRANDS[implied]!;
  return tokens.find((word) => /\p{L}/u.test(word) && !CONDITION_WORDS.has(word)) ?? null;
}

/** "Same product" key (equal key in another shop) and the brand "similar" stays within. */
export function productIdentity(title: string): { matchKey: string; brand: string | null } {
  const tokens = titleTokens(title);
  // A title of kind words only must not share an empty key with every other such title
  const matchKey = tokens.length > 0 ? [...tokens].sort().join(" ") : toSearchText(title);
  return { matchKey, brand: brandOf(tokens) };
}

/** Jaccard similarity of two word sets, 0 to 1. */
export function titleSimilarity(a: string[], b: string[]): number {
  const left = new Set(a);
  const right = new Set(b);
  const common = [...left].filter((word) => right.has(word)).length;
  const union = left.size + right.size - common;
  return union === 0 ? 0 : common / union;
}
