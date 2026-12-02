import express from "express";
import rateLimit from "express-rate-limit";
import { isValidObjectId, Types } from "mongoose";
import { z } from "zod";
import { CapturedEmail } from "../db/models/captured-email";
import { Product } from "../db/models/product";
import { saveProductCheck } from "../db/save-product-check";
import { createPriceDropNotifications } from "../modules/notifications/price-drops";

export const E2E_CONTROL_PORT = 5199;
// Far above what a test run sends; it only keeps the routes from being a free database hammer
const CONTROL_RATE_LIMIT = { windowMs: 60_000, limit: 1000 } as const;

const latestEmailQuery = z.object({ to: z.string().min(1) });
const priceDropBody = z.object({
  productId: z.string().refine(isValidObjectId),
  priceCents: z.number().int().positive(),
});

/**
 * What the E2E tests cannot do through the web: read the email the API sent, and drop a price
 * the way a wishlist check would (decision 5). It listens on 127.0.0.1 only and has no CORS.
 */
export function createControlApp(): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(rateLimit({ ...CONTROL_RATE_LIMIT, standardHeaders: "draft-8", legacyHeaders: false }));
  app.use(express.json());

  app.get("/emails/latest", async (req, res) => {
    const query = latestEmailQuery.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: "to is required" });
      return;
    }
    const email = await CapturedEmail.findOne({ to: query.data.to }, { subject: 1, text: 1 })
      .sort({ sentAt: -1, _id: -1 })
      .lean();
    if (!email) {
      res.status(404).json({ error: "no email to this address" });
      return;
    }
    res.json({ subject: email.subject, text: email.text });
  });

  app.post("/price-drop", async (req, res) => {
    const body = priceDropBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "productId and a positive priceCents are required" });
      return;
    }
    const productId = new Types.ObjectId(body.data.productId);
    const before = await Product.findById(productId, { regularPriceCents: 1 }).lean();
    if (!before) {
      res.status(404).json({ error: "no such product" });
      return;
    }
    const { priceCents } = body.data;
    const regular = before.regularPriceCents ?? null;
    const now = new Date();
    // The same write as a product page check, then the same rule the worker runs after one
    await saveProductCheck(
      productId,
      {
        status: "ok",
        page: {
          priceCents,
          regularPriceCents: regular !== null && regular > priceCents ? regular : null,
          available: true,
        },
      },
      now,
    );
    const created = await createPriceDropNotifications(now);
    res.json({ notifications: created.length });
  });

  return app;
}
