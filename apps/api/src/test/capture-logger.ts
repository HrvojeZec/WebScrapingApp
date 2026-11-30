import { pino, type Logger } from "pino";

/** A logger that keeps every line in memory, for tests that check what reaches the log. */
export function createCaptureLogger(): { logger: Logger; output: () => string } {
  const lines: string[] = [];
  const logger = pino({ level: "info" }, { write: (line: string) => void lines.push(line) });
  return { logger, output: () => lines.join("") };
}
