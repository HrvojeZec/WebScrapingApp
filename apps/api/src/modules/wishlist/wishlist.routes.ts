import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import {
  LIMITS,
  objectIdSchema,
  PRODUCT_LINK_MESSAGE,
  productLinkBodySchema,
  wishlistItemBodySchema,
  type PendingLinksDto,
  type WishlistDto,
  type WishlistItemBody,
  type WishlistItemResponse,
} from "@storeseeker/shared";
import { AppError } from "../../http/errors";
import { validate } from "../../http/validate";
import { sessionUser, type Sessions } from "../auth/session";
import { addProductLink, pendingLinks, removeLinkJob } from "./links.service";
import { listWishlist, removeWishlistItem, saveWishlistItem } from "./wishlist.service";

const productParams = z.object({ productId: objectIdSchema });
const productIdOf = (params: unknown) =>
  new Types.ObjectId((params as { productId: string }).productId);
const jobParams = z.object({ jobId: objectIdSchema });

const invalidLink = () => new AppError(400, "invalid_product_link", PRODUCT_LINK_MESSAGE);

// requireUser comes first, so a guest gets 401 whatever the request holds
export function createWishlistRouter({
  sessions,
  now,
}: {
  sessions: Sessions;
  now: () => Date;
}): Router {
  const router = Router();

  router.post("/wishlist/links", sessions.requireUser, async (req, res) => {
    // Every way a link can be wrong gets the one sentence that names the three shops
    const parsed = productLinkBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) throw invalidLink();
    const { status, body } = await addProductLink(sessionUser(res)._id, parsed.data.url, now());
    res.status(status).json(body);
  });

  router.get("/wishlist/links/pending", sessions.requireUser, async (_req, res) => {
    const body: PendingLinksDto = { jobs: await pendingLinks(sessionUser(res)._id, now()) };
    res.json(body);
  });

  router.delete(
    "/wishlist/links/:jobId",
    sessions.requireUser,
    validate({ params: jobParams }),
    async (_req, res) => {
      const { jobId } = res.locals.params as { jobId: string };
      await removeLinkJob(sessionUser(res)._id, new Types.ObjectId(jobId));
      res.status(204).end();
    },
  );

  router.get("/wishlist", sessions.requireUser, async (_req, res) => {
    const body: WishlistDto = {
      items: await listWishlist(sessionUser(res)._id),
      max: LIMITS.wishlistMax,
    };
    res.json(body);
  });

  router.put(
    "/wishlist/:productId",
    sessions.requireUser,
    validate({ params: productParams, body: wishlistItemBodySchema }),
    async (_req, res) => {
      const { item, created } = await saveWishlistItem(
        sessionUser(res)._id,
        productIdOf(res.locals.params),
        res.locals.body as WishlistItemBody,
      );
      const body: WishlistItemResponse = { item };
      res.status(created ? 201 : 200).json(body);
    },
  );

  router.delete(
    "/wishlist/:productId",
    sessions.requireUser,
    validate({ params: productParams }),
    async (_req, res) => {
      await removeWishlistItem(sessionUser(res)._id, productIdOf(res.locals.params));
      res.status(204).end();
    },
  );

  return router;
}
