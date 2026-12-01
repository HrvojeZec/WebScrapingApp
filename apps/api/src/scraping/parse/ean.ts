const GTIN = /^(?:\d{8}|\d{12,14})$/;
const GTIN_12_LENGTH = 12;

// GS1 check digit: from the right, the digits before it weigh 3, 1, 3, 1, ...
function hasValidCheckDigit(digits: string): boolean {
  const body = digits.slice(0, -1);
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    const weight = (body.length - i) % 2 === 1 ? 3 : 1;
    sum += Number(body[i]) * weight;
  }
  return (10 - (sum % 10)) % 10 === Number(digits.at(-1));
}

/** Digits only, GTIN-8/12/13/14 with a valid check digit; 12 digits get a leading 0. */
export function normalizeEan(raw: string | null | undefined): string | undefined {
  const digits = raw?.trim() ?? "";
  if (!GTIN.test(digits) || !hasValidCheckDigit(digits)) return undefined;
  // A UPC-A code and the same product's EAN-13 differ only by that zero, so both shops match
  return digits.length === GTIN_12_LENGTH ? `0${digits}` : digits;
}
