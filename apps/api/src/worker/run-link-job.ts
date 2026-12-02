import {
  canonicalProductUrl,
  shopOfProductUrl,
  type ApiErrorCode,
  type JobStatus,
} from "@storeseeker/shared";
import { ScrapeJob, type ScrapeJobDocument } from "../db/models/scrape-job";
import { Store } from "../db/models/store";
import { User } from "../db/models/user";
import { WishlistItem } from "../db/models/wishlist-item";
import { saveLinkedProduct } from "../db/save-linked-product";
import { AppError } from "../http/errors";
import { addToWishlist } from "../modules/wishlist/wishlist.service";
import type { FetchOutcome } from "../scraping/http/polite-fetch";
import type { JobDeps } from "./run-categories-job";

const GONE_STATUSES = new Set([404, 410]);

function fetchError(outcome: Exclude<FetchOutcome, { kind: "ok" }>): ApiErrorCode {
  if (outcome.kind === "blocked") {
    return outcome.reason === "robots" ? "robots_forbidden" : "shop_unavailable";
  }
  return outcome.status !== undefined && GONE_STATUSES.has(outcome.status)
    ? "not_found"
    : "shop_unavailable";
}

// updateOne, not save(): the job is gone when its account was deleted while it ran
async function finish(job: ScrapeJobDocument, deps: JobDeps, error: ApiErrorCode | null) {
  const status: JobStatus = error ? "failed" : "succeeded";
  const finishedAt = new Date(deps.clock.now());
  await ScrapeJob.updateOne(
    { _id: job._id },
    error ? { $set: { status, error, finishedAt } } : { $set: { status, finishedAt } },
  );
  job.status = status;
  job.finishedAt = finishedAt;
  if (error) job.error = error;
}

/**
 * Reads one pasted product link: robots.txt and the polite client, the shop's product page
 * parser, the shared Product, then the user's wishlist item with source "link".
 */
export async function runLinkJob(
  job: ScrapeJobDocument,
  deps: JobDeps,
  signal: AbortSignal,
): Promise<void> {
  const url = job.url ? canonicalProductUrl(job.url) : null;
  const shop = job.url ? shopOfProductUrl(job.url) : null;
  const userId = job.userId;
  if (!url || !shop || !userId) return finish(job, deps, "invalid_product_link");
  if (!(await User.exists({ _id: userId }))) return finish(job, deps, "unauthorized");

  const store = await Store.findOne({ slug: shop }, { enabled: 1 }).lean();
  const adapter = deps.adapters[shop];
  // Product pages carry their prices in the first HTML of every shop, so no browser is needed
  const source = deps.sources.http;
  if (!store?.enabled || !adapter || !source) return finish(job, deps, "no_shops");

  signal.throwIfAborted();
  const outcome = await source.get(url, signal);
  if (outcome.kind !== "ok") return finish(job, deps, fetchError(outcome));
  const details = adapter.parseProductDetails(outcome.html, outcome.url);
  if (!details) return finish(job, deps, "not_a_product");

  const product = await saveLinkedProduct(shop, details, url, new Date(deps.clock.now()));
  try {
    await addToWishlist(userId, product._id, {}, { source: "link", exceptJob: job._id });
  } catch (error) {
    if (error instanceof AppError && error.code === "wishlist_full") {
      return finish(job, deps, "wishlist_full");
    }
    // The shop was turned off since the check above
    if (error instanceof AppError && error.code === "not_found") {
      return finish(job, deps, "no_shops");
    }
    throw error;
  }

  // deleteAccount removes the user first and the items after; an item written in between would
  // outlive the account
  if (!(await User.exists({ _id: userId }))) {
    await WishlistItem.deleteOne({ userId, productId: product._id });
    return finish(job, deps, "unauthorized");
  }
  return finish(job, deps, null);
}
