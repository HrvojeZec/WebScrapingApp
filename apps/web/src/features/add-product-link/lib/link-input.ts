import { PRODUCT_LINK_MESSAGE, productLinkSchema } from "@storeseeker/shared";
import { PRODUCT_LINK_TEXT } from "../model/constants";

/**
 * The sentence under the link field, or null. An empty field is fine until the form is sent; any
 * other wrong value, too long ones included, gets the sentence the API answers with.
 */
export function linkInputError(value: string, submitted: boolean): string | null {
  if (value.trim() === "") return submitted ? PRODUCT_LINK_MESSAGE : null;
  return productLinkSchema.safeParse(value).success ? null : PRODUCT_LINK_MESSAGE;
}

/** What the status under the field says after "Prati": a known product, or a link that waits. */
export function linkAddedText(outcome: "item" | "job"): string {
  return outcome === "item" ? PRODUCT_LINK_TEXT.added : PRODUCT_LINK_TEXT.queued;
}
