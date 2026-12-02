import { JOB_KINDS } from "@storeseeker/shared";
import { Meta } from "../db/models/meta";
import { ScheduleState } from "../db/models/schedule-state";
import { ensureStores } from "../db/stores";
import { seedDemo } from "../seed/seed-demo";

// A slot the schedule never reaches: a scheduled crawl would make the categories fresh before
// the refresh test clicks, and it would run at 7:00 or 19:00 in the middle of a run
const NEVER = new Date(9999, 0, 1);

/** Demo seed plus the three real shops, without the demo flag (decision 3). */
export async function seedE2eDataset(now: Date): Promise<void> {
  await seedDemo(now);
  await ensureStores();
  // Without the flag the API queues a refresh for the real shops, which the fake worker serves
  await Meta.deleteOne({ _id: "dataset" });
  await ScheduleState.insertMany(JOB_KINDS.map((kind) => ({ _id: kind, lastSlotAt: NEVER })));
}
