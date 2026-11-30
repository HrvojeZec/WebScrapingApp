import { loadEnv, type Env } from "./env";
import { loadOrExit } from "./load-or-exit";

export const env = loadOrExit(() => loadEnv());
export type { Env };
