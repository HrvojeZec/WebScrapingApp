import type { Types } from "mongoose";
import {
  API_ERROR_CODES,
  canonicalProductUrl,
  LIMITS,
  shopOfProductUrl,
  SHOPS,
  type ApiErrorCode,
  type LinkJobDto,
  type ProductLinkResponse,
  type ShopSlug,
} from "@storeseeker/shared";
import { Meta } from "../../db/models/meta";
import { Product } from "../../db/models/product";
import { ScrapeJob, type ScrapeJobDocument } from "../../db/models/scrape-job";
import { AppError } from "../../http/errors";
import { workerStatus } from "../../worker/heartbeat";
import { queuePosition } from "../../worker/queue";
import { enabledStores } from "../stores/stores.service";
import {
  ACTIVE_JOB_STATUSES,
  addToWishlist,
  countActiveLinkJobs,
  oneAtATimePerUser,
  usedPlaces,
  wishlistFull,
} from "./wishlist.service";

// A failed link stays listed for a day, so the user sees why and can paste it again
const FAILED_SHOWN_MS = 24 * 60 * 60 * 1000;

const demoDataset = () =>
  new AppError(
    409,
    "demo_dataset",
    "Demo podacima se poveznice ne dodaju. Za prave cijene pokreni radnika (upute su u README-u).",
  );
const shopDisabled = (shop: ShopSlug) =>
  new AppError(
    409,
    "no_shops",
    `Trgovina ${SHOPS[shop].name} trenutno nije uključena, pa njezine poveznice ne pratimo.`,
  );
const linkJobsLimit = () =>
  new AppError(
    409,
    "link_jobs_limit",
    `Već čekaju ${LIMITS.linkJobsActivePerUser} poveznice. Pričekaj da se dohvate pa dodaj sljedeću.`,
  );

const isApiErrorCode = (value: string): value is ApiErrorCode =>
  (API_ERROR_CODES as readonly string[]).includes(value);

function toLinkJobDto(
  job: ScrapeJobDocument,
  live: { queuePosition: number | null; workerOnline: boolean },
): LinkJobDto {
  const error = job.status === "failed" ? (job.error ?? "internal_error") : null;
  return {
    id: job.id as string,
    url: job.url ?? "",
    status: job.status,
    queuePosition: live.queuePosition,
    // "worker error" from the loop, or anything else that is no code, reads as internal_error
    error: error === null ? null : isApiErrorCode(error) ? error : "internal_error",
    createdAt: job.createdAt.toISOString(),
    workerOnline: live.workerOnline,
  };
}

async function describeLinkJobs(jobs: ScrapeJobDocument[], now: Date): Promise<LinkJobDto[]> {
  const [positions, worker] = await Promise.all([
    Promise.all(jobs.map((job) => queuePosition(job))),
    workerStatus(now),
  ]);
  return jobs.map((job, index) =>
    toLinkJobDto(job, { queuePosition: positions[index] ?? null, workerOnline: worker.online }),
  );
}

export type AddLinkResult = { status: 200 | 201 | 202; body: ProductLinkResponse };

/**
 * A known product goes on the list at once (201, or 200 when it was there); otherwise one job per
 * user and canonical URL waits for the worker (202). `rawUrl` has passed productLinkSchema.
 */
export function addProductLink(
  userId: Types.ObjectId,
  rawUrl: string,
  now: Date,
): Promise<AddLinkResult> {
  // Looking for an active job and queueing one are two steps, so two clicks give one job
  return oneAtATimePerUser(userId, () => addLink(userId, rawUrl, now));
}

// Pasting a failed link again is its retry: once that is accepted, one row per link remains
const dropFailed = (userId: Types.ObjectId, url: string) =>
  ScrapeJob.deleteMany({ userId, kind: "link", url, status: "failed" });

async function addLink(userId: Types.ObjectId, rawUrl: string, now: Date): Promise<AddLinkResult> {
  const url = canonicalProductUrl(rawUrl);
  const shop = shopOfProductUrl(rawUrl);
  if (!url || !shop) throw new Error("addProductLink needs a link that passed productLinkSchema");

  // The worker refuses the demo database, so a job here would wait in the queue forever
  if (await Meta.exists({ _id: "dataset", demo: true })) throw demoDataset();
  const stores = await enabledStores();
  if (!stores.has(shop)) throw shopDisabled(shop);

  // Only a shortcut: a product a listing saved under another URL form is found by the worker
  // through its id, after it reads the page
  const known = await Product.findOne({ storeSlug: shop, url }, { _id: 1 }).lean();
  if (known) {
    const { item, created } = await addToWishlist(userId, known._id, {}, { source: "link" });
    await dropFailed(userId, url);
    return { status: created ? 201 : 200, body: { item } };
  }

  const active = await ScrapeJob.findOne({
    userId,
    kind: "link",
    url,
    status: { $in: ACTIVE_JOB_STATUSES },
  });
  if (active) return { status: 202, body: { job: (await describeLinkJobs([active], now))[0]! } };

  if ((await countActiveLinkJobs(userId)) >= LIMITS.linkJobsActivePerUser) throw linkJobsLimit();
  if ((await usedPlaces(userId, [...stores.keys()])) >= LIMITS.wishlistMax) throw wishlistFull();

  const job = await ScrapeJob.create({
    kind: "link",
    source: "request",
    priority: 0,
    url,
    userId,
    status: "queued",
    createdAt: now,
  });
  await dropFailed(userId, url);
  return { status: 202, body: { job: (await describeLinkJobs([job], now))[0]! } };
}

/** Queued and running links, and the ones that failed in the last day; newest first. */
export async function pendingLinks(userId: Types.ObjectId, now: Date): Promise<LinkJobDto[]> {
  const jobs = await ScrapeJob.find({
    userId,
    kind: "link",
    $or: [
      { status: { $in: ACTIVE_JOB_STATUSES } },
      { status: "failed", finishedAt: { $gte: new Date(now.getTime() - FAILED_SHOWN_MS) } },
    ],
  }).sort({ createdAt: -1, _id: -1 });
  return describeLinkJobs(jobs, now);
}

/** A failed link the user dismissed, or a queued one taken back; the worker owns a running one. */
export async function removeLinkJob(userId: Types.ObjectId, jobId: Types.ObjectId): Promise<void> {
  await ScrapeJob.deleteOne({
    _id: jobId,
    userId,
    kind: "link",
    status: { $in: ["queued", "failed"] },
  });
}
