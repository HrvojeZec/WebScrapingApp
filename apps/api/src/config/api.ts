import { loadApiEnv, type ApiEnv } from "./env";
import { loadOrExit } from "./load-or-exit";

/** The API server's settings: everything in env plus JWT_SECRET. */
export const apiEnv = loadOrExit(() => loadApiEnv());
export type { ApiEnv };
