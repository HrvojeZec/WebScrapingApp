import type { Types } from "mongoose";
import { LIMITS, type ProductCheckStatus, type ShopSlug } from "@storeseeker/shared";
import { Product } from "../db/models/product";
import type { ScrapeJobDocument } from "../db/models/scrape-job";
import { Store } from "../db/models/store";
import { WishlistItem } from "../db/models/wishlist-item";
import { saveProductCheck, type ProductCheck } from "../db/save-product-check";
import type { FetchOutcome } from "../scraping/http/polite-fetch";
import type { ShopAdapter } from "../scraping/shops/types";
import { jobStatusFrom, storeStatusFromChecks } from "./job-status";
import type { JobDeps } from "./run-categories-job";

type Target = { _id: Types.ObjectId; storeSlug: string; url: string };
type CheckResult = { check: ProductCheck; requested: boolean; error: string | null };

const GONE_STATUSES = new Set([404, 410]);

// The wishlisted products of the job's shops, the longest unchecked first (never checked sorts
// first), so a cut at the limit leaves the freshest for the next job
async function productsToCheck(
  job: ScrapeJobDocument,
  deps: JobDeps,
): Promise<Map<string, Target[]>> {
  const max = deps.priceCheckMax ?? LIMITS.priceCheckProductsMax;
  const filter = {
    _id: { $in: await WishlistItem.distinct("productId") },
    storeSlug: { $in: job.perStore.map((part) => part.storeSlug) },
  };
  const products = await Product.find(filter, { storeSlug: 1, url: 1 })
    .sort({ priceCheckedAt: 1, _id: 1 })
    .limit(max)
    .lean();
  if (products.length === max) {
    const wishlisted = await Product.countDocuments(filter);
    if (wishlisted > max) deps.logger?.warn({ wishlisted, max }, "price check limit reached");
  }

  const byShop = new Map<string, Target[]>();
  for (const product of products) {
    byShop.set(product.storeSlug, [...(byShop.get(product.storeSlug) ?? []), product]);
  }
  return byShop;
}

function checkFrom(outcome: FetchOutcome, adapter: ShopAdapter): CheckResult {
  if (outcome.kind === "ok") {
    const page = adapter.parseProduct(outcome.html, outcome.url);
    // A redirect to a category or the home page: the product may still exist, so nothing changes
    if (!page) return { check: { status: "error" }, requested: true, error: "not a product page" };
    return { check: { status: "ok", page }, requested: true, error: null };
  }
  if (outcome.kind === "blocked") {
    if (outcome.reason === "robots") {
      return {
        check: { status: "skipped" },
        requested: false,
        error: "robots.txt forbids a product page",
      };
    }
    return {
      check: { status: "blocked" },
      requested: true,
      error: `blocked: ${outcome.reason} (${outcome.status})`,
    };
  }
  if (outcome.status !== undefined && GONE_STATUSES.has(outcome.status)) {
    return { check: { status: "gone" }, requested: true, error: null };
  }
  return { check: { status: "error" }, requested: true, error: outcome.message };
}

/** Checks every wishlisted product of the job's shops once, oldest priceCheckedAt first. */
export async function runProductsJob(
  job: ScrapeJobDocument,
  deps: JobDeps,
  signal: AbortSignal,
): Promise<void> {
  const byShop = await productsToCheck(job, deps);
  // Product pages carry their prices in the first HTML of every shop, so no browser is needed
  const source = deps.sources.http;

  for (const part of job.perStore) {
    signal.throwIfAborted();
    const slug = part.storeSlug as ShopSlug;
    const store = await Store.findOne({ slug }, { enabled: 1 }).lean();
    const adapter = deps.adapters[slug];
    if (!store?.enabled || !adapter || !source) {
      part.status = "error";
      part.error = store?.enabled ? "no adapter for this shop" : "store disabled";
      await job.save();
      continue;
    }

    part.status = "running";
    await job.save();
    const checks: ProductCheckStatus[] = [];
    for (const product of byShop.get(slug) ?? []) {
      signal.throwIfAborted();
      const outcome = await source.get(product.url, signal);
      const { check, requested, error } = checkFrom(outcome, adapter);
      await saveProductCheck(product._id, check, new Date(deps.clock.now()));

      checks.push(check.status);
      if (requested) part.pages += 1;
      if (check.status === "ok" || check.status === "gone") part.products += 1;
      part.error ??= error;
      await job.save();
      if (check.status === "blocked") break;
    }

    part.status = storeStatusFromChecks(checks);
    await job.save();
  }

  job.status = jobStatusFrom(job.perStore.map((part) => part.status));
  job.finishedAt = new Date(deps.clock.now());
  await job.save();

  try {
    await deps.onPricesChecked?.(job.finishedAt);
  } catch (error) {
    // The prices are saved; alerts that failed now are caught by the next job
    deps.logger?.error({ err: error, jobId: job.id }, "price alerts failed");
  }
}
