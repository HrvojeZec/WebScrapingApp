import { Router, type Request } from "express";
import { z } from "zod";
import {
  CATEGORY_CATALOG,
  createScrapeBodySchema,
  objectIdSchema,
  type CreateScrapeBody,
  type CreateScrapeResponse,
} from "@storeseeker/shared";
import { Meta } from "../../db/models/meta";
import { ScrapeJob } from "../../db/models/scrape-job";
import { AppError, badRequest, notFound } from "../../http/errors";
import { createOneAtATime } from "../../http/one-at-a-time";
import type { RateLimiter } from "../../http/rate-limit";
import { validate } from "../../http/validate";
import { sellsAnyOf } from "../../scraping/shops/registry";
import { enqueueCategoriesJob, findActiveJobCovering } from "../../worker/queue";
import { trackedCategories } from "../categories/categories.service";
import { describeJob, enabledShopSlugs, freshSince } from "./scrapes.service";

export type ScrapesDeps = { now: () => Date; refreshLimiter: RateLimiter };

const resetTime = new Intl.DateTimeFormat("hr-HR", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Zagreb",
});

const noShops = () => new AppError(409, "no_shops", "Nijedna trgovina trenutno nije uključena.");
const demoDataset = () =>
  new AppError(
    409,
    "demo_dataset",
    "Demo podaci se ne osvježavaju. Za prave cijene pokreni radnika (upute su u README-u).",
  );
const noShopsSelling = () =>
  new AppError(409, "no_shops", "Nijedna uključena trgovina ne prodaje odabrane kategorije.");

// The client address is the only key there is: nothing about the user is stored
const clientKey = (req: Request) => req.ip ?? req.socket.remoteAddress ?? "unknown";

export function createScrapesRouter({ now, refreshLimiter }: ScrapesDeps): Router {
  const router = Router();
  // Looking for an active job and queueing a new one are two steps
  const oneAtATime = createOneAtATime();

  router.post("/scrapes", validate({ body: createScrapeBodySchema }), async (req, res) => {
    const body = res.locals.body as CreateScrapeBody;
    const tracked = await trackedCategories();
    const categories = body?.categories ?? tracked;
    // An extra category is crawled only once someone tracks it, never by a refresh
    const untracked = categories.find((category) => !tracked.includes(category));
    if (untracked)
      throw badRequest(`Kategorija ${CATEGORY_CATALOG[untracked].label} se još ne prati.`);
    // The worker refuses the demo database, so a job here would wait in the queue forever
    if (await Meta.exists({ _id: "dataset", demo: true })) throw demoDataset();

    const { status, payload } = await oneAtATime(async () => {
      const time = now();
      const active = await findActiveJobCovering(categories);
      if (active) return reply(202, { fresh: false, job: await describeJob(active, time) });

      const shops = await enabledShopSlugs();
      // Before the limit: a click that cannot queue anything must not use up a refresh
      if (shops.length === 0) throw noShops();
      if (!shops.some((shop) => sellsAnyOf(shop, categories))) throw noShopsSelling();
      const lastCrawledAt = await freshSince(shops, categories, time);
      if (lastCrawledAt)
        return reply(200, { fresh: true, lastCrawledAt: lastCrawledAt.toISOString() });

      const verdict = refreshLimiter.consume(clientKey(req), time);
      if (!verdict.ok) {
        throw new AppError(
          429,
          "rate_limited",
          `Cijene si nedavno osvježio. Pokušaj ponovo nakon ${resetTime.format(verdict.resetAt)}.`,
          { resetAt: verdict.resetAt.toISOString() },
        );
      }
      const job = await enqueueCategoriesJob({ source: "request", categories, now: time });
      if (!job) throw noShops();
      return reply(202, { fresh: false, job: await describeJob(job, time) });
    });
    res.status(status).json(payload);
  });

  router.get(
    "/scrapes/:id",
    validate({ params: z.object({ id: objectIdSchema }) }),
    async (_req, res) => {
      const { id } = res.locals.params as { id: string };
      const job = await ScrapeJob.findById(id);
      if (!job) throw notFound("Ovaj posao ne postoji ili je istekao.");
      res.json(await describeJob(job, now()));
    },
  );

  return router;
}

function reply(status: 200 | 202, payload: CreateScrapeResponse) {
  return { status, payload };
}
