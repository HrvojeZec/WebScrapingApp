import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import {
  LIMITS,
  objectIdSchema,
  wishlistItemBodySchema,
  type WishlistDto,
  type WishlistItemBody,
  type WishlistItemResponse,
} from "@storeseeker/shared";
import { validate } from "../../http/validate";
import { sessionUser, type Sessions } from "../auth/session";
import { listWishlist, removeWishlistItem, saveWishlistItem } from "./wishlist.service";

const productParams = z.object({ productId: objectIdSchema });
const productIdOf = (params: unknown) =>
  new Types.ObjectId((params as { productId: string }).productId);

// requireUser comes first, so a guest gets 401 whatever the request holds
export function createWishlistRouter({ sessions }: { sessions: Sessions }): Router {
  const router = Router();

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
