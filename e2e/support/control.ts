import { CONTROL_URL } from "./urls";

/** The newest email the API sent to `to`; throws when there is none. */
export async function latestEmail(to: string): Promise<{ subject: string; text: string }> {
  const response = await fetch(`${CONTROL_URL}/emails/latest?to=${encodeURIComponent(to)}`);
  if (!response.ok) throw new Error(`No email to ${to} (${response.status})`);
  return (await response.json()) as { subject: string; text: string };
}

/** A new, lower price for a product, saved the way a wishlist check saves it. */
export async function dropPrice(productId: string, priceCents: number): Promise<void> {
  const response = await fetch(`${CONTROL_URL}/price-drop`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, priceCents }),
  });
  if (!response.ok) throw new Error(`Price drop failed (${response.status})`);
}
