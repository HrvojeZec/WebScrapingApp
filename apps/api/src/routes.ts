import { Router } from "express";
import { createAuthRouter, type AuthDeps } from "./modules/auth/auth.routes";
import { createCategoriesRouter } from "./modules/categories/categories.routes";
import { createDealsRouter } from "./modules/deals/deals.routes";
import { createHealthRouter } from "./modules/health/health.routes";
import { createNotificationsRouter } from "./modules/notifications/notifications.routes";
import metaRoutes from "./modules/meta/meta.routes";
import { createProductsRouter } from "./modules/products/products.routes";
import { createScrapesRouter, type ScrapesDeps } from "./modules/scrapes/scrapes.routes";
import storesRoutes from "./modules/stores/stores.routes";
import suggestionsRoutes from "./modules/suggestions/suggestions.routes";
import { createWishlistRouter } from "./modules/wishlist/wishlist.routes";

export function createApiRouter(deps: ScrapesDeps & AuthDeps): Router {
  const router = Router();
  router.use(createHealthRouter(deps));
  router.use(metaRoutes);
  router.use(storesRoutes);
  router.use(createProductsRouter(deps));
  router.use(createDealsRouter());
  router.use(suggestionsRoutes);
  router.use(createScrapesRouter(deps));
  router.use(createCategoriesRouter(deps));
  router.use(createAuthRouter(deps));
  router.use(createWishlistRouter(deps));
  router.use(createNotificationsRouter(deps));
  return router;
}
