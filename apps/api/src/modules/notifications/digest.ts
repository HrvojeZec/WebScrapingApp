import { EMAIL_LINK_PATHS } from "@storeseeker/shared";
import { Store } from "../../db/models/store";
import { User } from "../../db/models/user";
import { sendSafely } from "../../email/send-safely";
import { priceDropDigestMessage, type DigestItem } from "../../email/templates";
import type { Mailer } from "../../email/types";
import type { Logger } from "../../http/logger";
import type { CreatedNotification } from "./price-drops";

export type DigestDeps = { mailer: Mailer; clientUrl: string; logger: Logger };

/** One email per user with a verified address and emailAlerts; returns how many were sent. */
export async function sendPriceDropDigests(
  created: CreatedNotification[],
  { mailer, clientUrl, logger }: DigestDeps,
): Promise<number> {
  if (created.length === 0) return 0;

  const byUser = new Map<string, CreatedNotification[]>();
  for (const entry of created) {
    const key = entry.userId.toHexString();
    byUser.set(key, [...(byUser.get(key) ?? []), entry]);
  }
  // Read now, not when the notifications were made: the account may be gone or have opted out
  const users = await User.find(
    {
      _id: { $in: [...byUser.keys()] },
      emailVerifiedAt: { $ne: null },
      // Accounts made before the setting existed have no field and count as on
      emailAlerts: { $ne: false },
    },
    { email: 1 },
  ).lean();
  if (users.length === 0) return 0;

  const slugs = [...new Set(created.map((entry) => entry.product.storeSlug))];
  const stores = await Store.find({ slug: { $in: slugs } }, { slug: 1, name: 1 }).lean();
  const storeNames = new Map(stores.map((store) => [store.slug, store.name]));
  const accountLink = new URL(EMAIL_LINK_PATHS.account, clientUrl).toString();

  let sent = 0;
  for (const user of users) {
    const entries = byUser.get(user._id.toHexString()) ?? [];
    const items: DigestItem[] = entries.map(({ notification, product }) => ({
      title: product.title,
      storeName: storeNames.get(product.storeSlug) ?? product.storeSlug,
      previousPriceCents: notification.previousPriceCents,
      priceCents: notification.priceCents,
      link: new URL(
        `${EMAIL_LINK_PATHS.product}/${product._id.toHexString()}`,
        clientUrl,
      ).toString(),
    }));
    // sendSafely logs a failure with the subject only, so one bad address stops nobody else
    if (await sendSafely(mailer, priceDropDigestMessage(user.email, items, accountLink), logger)) {
      sent += 1;
    }
  }
  return sent;
}
