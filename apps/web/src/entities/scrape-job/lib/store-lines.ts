import type { StoreDto, StoreJobDto, StoreSlug } from "@storeseeker/shared";
import { describeStoreJob } from "./describe-job";

export type JobStoreLine = { storeSlug: StoreSlug; name: string; text: string };

/** One line per store of a job; a store the list does not know is shown by its slug. */
export function jobStoreLines(perStore: StoreJobDto[], stores: StoreDto[]): JobStoreLine[] {
  const names = new Map(stores.map((store) => [store.slug, store.name]));
  return perStore.map((storeJob) => ({
    storeSlug: storeJob.storeSlug,
    name: names.get(storeJob.storeSlug) ?? storeJob.storeSlug,
    text: describeStoreJob(storeJob),
  }));
}
