import type { JobStatus, LinkJobDto } from "@storeseeker/shared";

const ACTIVE: ReadonlySet<JobStatus> = new Set(["queued", "running"]);

/** Whether the worker still has to read this link; such a link takes a wishlist place. */
export function isLinkActive(job: LinkJobDto): boolean {
  return ACTIVE.has(job.status);
}

/** Ids of the pasted links the worker has not finished yet. */
export function activeLinkIds(jobs: readonly LinkJobDto[]): Set<string> {
  return new Set(jobs.filter(isLinkActive).map((job) => job.id));
}

/**
 * Whether a link that was active before has finished: it left the pending list (it is a wishlist
 * item now) or it failed. Then the wishlist has to be read again.
 */
export function settledSince(before: ReadonlySet<string>, jobs: readonly LinkJobDto[]): boolean {
  const stillActive = activeLinkIds(jobs);
  return [...before].some((id) => !stillActive.has(id));
}
