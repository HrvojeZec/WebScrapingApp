import { targetPriceCentsSchema } from "@storeseeker/shared";
import { eurosFromInput } from "@/shared/lib/euros-input";
import { CENTS_PER_EURO } from "../model/constants";

/** A target price field read as cents, null for an empty field, or the sentence why not. */
export type TargetInput = { value: number | null } | { error: string };

export function targetCentsFromInput(input: string | number): TargetInput {
  const euros = eurosFromInput(input);
  if ("error" in euros) return euros;
  if (euros.value === undefined) return { value: null };
  const cents = euros.value * CENTS_PER_EURO;
  // The API's own check, so the field says the same sentence as a refused request would
  const checked = targetPriceCentsSchema.safeParse(cents);
  return checked.success ? { value: cents } : { error: checked.error.issues[0]!.message };
}

/** What the field shows for a saved target price. */
export function targetDraft(targetPriceCents: number | null): string | number {
  return targetPriceCents === null ? "" : targetPriceCents / CENTS_PER_EURO;
}
