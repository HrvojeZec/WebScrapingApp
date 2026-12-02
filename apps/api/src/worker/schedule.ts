import { mongo } from "mongoose";
import type { JobKind } from "@storeseeker/shared";
import type { ScrapeJobDocument } from "../db/models/scrape-job";
import { ScheduleState } from "../db/models/schedule-state";
import { trackedCategories } from "../modules/categories/categories.service";
import {
  enqueueCategoriesJob,
  enqueueProductsJob,
  findActiveJobCovering,
  hasActiveJob,
} from "./queue";

// A link job runs only when someone pastes a link
type ScheduledKind = Exclude<JobKind, "link">;

/** Local hours of the worker's computer when each kind of job is due. */
export const SCHEDULE_HOURS: Record<ScheduledKind, readonly number[]> = {
  categories: [7, 19],
  products: [8, 20],
};
const DUPLICATE_KEY = 11_000;

/** The latest slot at or before `now`, in local time, so it stays 7:00 across daylight saving. */
export function latestSlot(now: Date, hours: readonly number[]): Date {
  const latestFirst = [...hours].sort((a, b) => b - a);
  for (let daysBack = 0; daysBack <= 1; daysBack += 1) {
    for (const hour of latestFirst) {
      const slot = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysBack, hour);
      if (slot.getTime() <= now.getTime()) return slot;
    }
  }
  throw new Error("hours must not be empty");
}

// Moves the state to `slot` only if it was older, in one write, so two calls cannot both win
async function claimSlot(kind: ScheduledKind, now: Date): Promise<boolean> {
  const slot = latestSlot(now, SCHEDULE_HOURS[kind]);
  try {
    const result = await ScheduleState.updateOne(
      { _id: kind, lastSlotAt: { $lt: slot } },
      { $set: { lastSlotAt: slot } },
      { upsert: true },
    );
    return result.modifiedCount + result.upsertedCount > 0;
  } catch (error) {
    // The state exists and is already at this slot: the upsert tried to insert a second one
    if (error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY) return false;
    throw error;
  }
}

async function scheduledCrawl(now: Date): Promise<ScrapeJobDocument | null> {
  if (!(await claimSlot("categories", now))) return null;
  const categories = await trackedCategories();
  if (await findActiveJobCovering(categories)) return null;
  return enqueueCategoriesJob({ source: "schedule", categories, now });
}

async function scheduledPriceCheck(now: Date): Promise<ScrapeJobDocument | null> {
  if (!(await claimSlot("products", now))) return null;
  if (await hasActiveJob("products")) return null;
  return enqueueProductsJob({ source: "schedule", now });
}

/**
 * One job per kind per due slot, however many slots a stopped worker missed. The crawl is
 * queued first, so it runs before a wishlist job due at the same time.
 */
export async function enqueueScheduledIfDue(now: Date): Promise<ScrapeJobDocument[]> {
  const crawl = await scheduledCrawl(now);
  const priceCheck = await scheduledPriceCheck(now);
  return [crawl, priceCheck].filter((job) => job !== null);
}
