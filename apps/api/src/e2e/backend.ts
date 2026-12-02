import type { Server } from "node:http";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { createApp } from "../app";
import { createCaptureMailer } from "../email/capture-mailer";
import { createLogger } from "../http/logger";
import { sendPriceDropDigests } from "../modules/notifications/digest";
import { createPriceDropNotifications } from "../modules/notifications/price-drops";
import { systemClock } from "../scraping/http/clock";
import { SHOP_ADAPTERS } from "../scraping/shops/registry";
import { startWorker } from "../worker/loop";
import { createControlApp, E2E_CONTROL_PORT } from "./control";
import { seedE2eDataset } from "./e2e-dataset";
import { createFixtureSource, fixturePageMap } from "./fixture-source";

// The E2E backend for Playwright: no .env, no Atlas and no request to a shop (plan v1.0, Task 1)
const API_PORT = 5100;
const WEB_URL = "http://localhost:4174";
// Signs sessions of throwaway accounts in a throwaway database; never used anywhere else
const JWT_SECRET = "e2e-only-secret-for-throwaway-sessions";
const POLL_MS = 300;
const LOCALHOST = "127.0.0.1";

const logger = createLogger("warn");

function listen(app: ReturnType<typeof createApp>, port: number, host?: string): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = host ? app.listen(port, host) : app.listen(port);
    server.once("listening", () => resolve(server));
    server.once("error", reject);
  });
}

function close(server: Server): Promise<void> {
  return new Promise((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  });
}

async function main() {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri(), { dbName: "storeseeker-e2e" });
  await seedE2eDataset(new Date());

  const mailer = createCaptureMailer();
  const api = await listen(
    createApp({ clientUrl: WEB_URL, logger, jwtSecret: JWT_SECRET, secureCookies: false, mailer }),
    API_PORT,
  );

  const source = createFixtureSource(fixturePageMap(SHOP_ADAPTERS));
  const worker = startWorker({
    sources: { http: source, browser: source },
    adapters: SHOP_ADAPTERS,
    clock: systemClock,
    logger,
    pollMs: POLL_MS,
    onPricesChecked: async (now) => {
      const created = await createPriceDropNotifications(now);
      await sendPriceDropDigests(created, { mailer, clientUrl: WEB_URL, logger });
    },
  });

  const control = await listen(createControlApp(), E2E_CONTROL_PORT, LOCALHOST);
  console.log(`E2E backend ready: API :${API_PORT}, control ${LOCALHOST}:${E2E_CONTROL_PORT}`);

  const shutdown = () => {
    worker
      .stop()
      .then(() => Promise.all([close(api), close(control)]))
      .then(() => mongoose.disconnect())
      .then(() => mongod.stop())
      .catch((error: unknown) => {
        logger.error({ err: error }, "E2E backend did not stop cleanly");
        process.exitCode = 1;
      });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

main().catch((error: unknown) => {
  logger.fatal({ err: error }, "E2E backend failed to start");
  process.exit(1);
});
