import { LIMITS } from "@storeseeker/shared";
import { EUROS_INPUT_TEXT } from "@/shared/constants/ui";

/** A price field read as whole euros (the API's unit), no value, or the sentence why not. */
export type PriceInput = { value: number | undefined } | { error: string };

// NumberInput hands over its value unformatted: no thousands dots, and "." is the decimal point
// (cents ending in 0 come as a string), so only digits are whole euros
const WHOLE_EUROS = /^\d+$/;

export function eurosFromInput(input: string | number): PriceInput {
  let euros: number;
  if (typeof input === "number") {
    euros = input;
  } else {
    const text = input.trim();
    if (text === "") return { value: undefined };
    if (!WHOLE_EUROS.test(text)) return { error: EUROS_INPUT_TEXT.wholeEuros };
    euros = Number(text);
  }
  if (!Number.isInteger(euros) || euros < 0) return { error: EUROS_INPUT_TEXT.wholeEuros };
  if (euros > LIMITS.priceFilterMaxEuros) return { error: EUROS_INPUT_TEXT.tooHigh };
  return { value: euros };
}
