export const MARK_READ_NOTICES = {
  failed: "Obavijest nije označena kao pročitana.",
  allFailed: "Obavijesti nisu označene kao pročitane.",
} as const;

/** Every write to the notifications starts with this key, so a refetch waits for the last one. */
export const NOTIFICATIONS_WRITE_KEY = ["notifications", "read"] as const;

/** One queue, so "Označi sve" sent after a click is not overtaken by the click's request. */
export const NOTIFICATIONS_WRITE_SCOPE = { id: "notifications" } as const;
