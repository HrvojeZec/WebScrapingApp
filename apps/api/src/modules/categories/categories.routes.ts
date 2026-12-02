import { Router } from "express";
import {
  CATEGORY_SLUGS,
  type CategoryDto,
  type CategorySlug,
  type TrackCategoryResponse,
} from "@storeseeker/shared";
import { CategoryState } from "../../db/models/category-state";
import { Meta } from "../../db/models/meta";
import { AppError, notFound } from "../../http/errors";
import { createOneAtATime } from "../../http/one-at-a-time";
import { enqueueCategoriesJob } from "../../worker/queue";
import { sessionUser, type Sessions } from "../auth/session";
import { describeJob, enabledShopSlugs } from "../scrapes/scrapes.service";
import { isTracked, listCategories, shopsSelling } from "./categories.service";

export type CategoriesDeps = { now: () => Date; sessions: Sessions };

const isCategorySlug = (value: string): value is CategorySlug =>
  (CATEGORY_SLUGS as readonly string[]).includes(value);

const demoDataset = () =>
  new AppError(
    409,
    "demo_dataset",
    "Demo podacima se kategorije ne dodaju. Za prave cijene pokreni radnika (upute su u README-u).",
  );
const noShops = () =>
  new AppError(409, "no_shops", "Nijedna uključena trgovina ne prodaje ovu kategoriju.");

export function createCategoriesRouter({ now, sessions }: CategoriesDeps): Router {
  const router = Router();
  // Checking the state and queueing the first crawl are two steps
  const oneAtATime = createOneAtATime();

  router.get("/categories", async (_req, res) => {
    const body: CategoryDto[] = await listCategories();
    res.json(body);
  });

  // requireUser comes first, so a guest gets 401 whatever the slug
  router.post("/categories/:slug/track", sessions.requireUser, async (req, res) => {
    const slug = req.params.slug as string;
    if (!isCategorySlug(slug)) throw notFound("Ta kategorija ne postoji.");
    const user = sessionUser(res);

    const { status, payload } = await oneAtATime(async () => {
      if (await isTracked(slug)) return reply(200, { tracked: true });
      // The worker refuses the demo database, so the job would wait in the queue forever
      if (await Meta.exists({ _id: "dataset", demo: true })) throw demoDataset();
      if (shopsSelling(slug, await enabledShopSlugs()).length === 0) throw noShops();

      const time = now();
      const job = await enqueueCategoriesJob({ source: "request", categories: [slug], now: time });
      if (!job) throw noShops();
      await CategoryState.updateOne(
        { _id: slug },
        { $set: { trackedSince: time, trackedBy: user._id } },
        { upsert: true },
      );
      return reply(202, await describeJob(job, time));
    });
    res.status(status).json(payload);
  });

  return router;
}

function reply(status: 200 | 202, payload: TrackCategoryResponse) {
  return { status, payload };
}
