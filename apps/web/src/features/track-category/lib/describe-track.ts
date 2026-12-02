import type { ScrapeJobDto } from "@storeseeker/shared";
import { TRACK_JOB_TEXT, TRACK_TEXT } from "../model/constants";

/** The sentence under "Dodaj u praćenje" while the category's first crawl waits, runs or ended. */
export function describeTrack(job: ScrapeJobDto): string {
  if (job.status !== "queued") return TRACK_JOB_TEXT[job.status];
  return job.workerOnline ? TRACK_TEXT.queued : TRACK_TEXT.workerOffline;
}
