import type { ApiErrorCode, LinkJobDto } from "@storeseeker/shared";
import { PENDING_LINK_TEXT as TEXT } from "../model/constants";

const POSITION_FROM_ONE = 1;

/** What a pasted link that is not on the list yet is doing, as one sentence. */
export function pendingLinkText(job: LinkJobDto): string {
  if (job.status === "running") return TEXT.running;
  if (job.status === "queued") {
    if (!job.workerOnline) return TEXT.workerOffline;
    return TEXT.queued((job.queuePosition ?? 0) + POSITION_FROM_ONE);
  }
  return failureText(job.error);
}

function failureText(error: ApiErrorCode | null): string {
  return (error !== null && TEXT.failures[error]) || TEXT.failed;
}

const SCHEME_AND_WWW = /^https?:\/\/(?:www\.)?/;

/** The link as a row shows it: without `https://www.`, which every pasted link starts with. */
export function linkLabel(url: string): string {
  return url.replace(SCHEME_AND_WWW, "");
}
