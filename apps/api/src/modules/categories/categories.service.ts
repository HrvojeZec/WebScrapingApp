import {
  CATEGORY_CATALOG,
  CATEGORY_SLUGS,
  SHOP_SLUGS,
  type CategoryDto,
  type CategorySlug,
  type ShopSlug,
} from "@storeseeker/shared";
import { CategoryState } from "../../db/models/category-state";
import { Product } from "../../db/models/product";
import { SHOP_ADAPTERS } from "../../scraping/shops/registry";
import { enabledShopSlugs } from "../scrapes/scrapes.service";
import { enabledStores } from "../stores/stores.service";
import { toCategoryDto } from "./to-dto";

/** Core categories and the extras someone added, in catalog order. */
export async function trackedCategories(): Promise<CategorySlug[]> {
  const states = await CategoryState.find({ trackedSince: { $ne: null } }, { _id: 1 }).lean();
  const extras = new Set<string>(states.map((state) => state._id));
  return CATEGORY_SLUGS.filter((slug) => CATEGORY_CATALOG[slug].core || extras.has(slug));
}

export async function isTracked(slug: CategorySlug): Promise<boolean> {
  if (CATEGORY_CATALOG[slug].core) return true;
  return (await CategoryState.exists({ _id: slug, trackedSince: { $ne: null } })) !== null;
}

/** The given enabled shops that have a listing of the category, in SHOP_SLUGS order. */
export function shopsSelling(slug: CategorySlug, enabled: readonly ShopSlug[]): ShopSlug[] {
  return SHOP_SLUGS.filter(
    (shop) => enabled.includes(shop) && (SHOP_ADAPTERS[shop].categories[slug]?.length ?? 0) > 0,
  );
}

export async function listCategories(): Promise<CategoryDto[]> {
  const [tracked, shops, stores] = await Promise.all([
    trackedCategories(),
    enabledShopSlugs(),
    enabledStores(),
  ]);
  // Counted as search counts: available products of enabled stores
  const counts = await Product.aggregate<{ _id: CategorySlug; count: number }>([
    { $match: { available: true, storeSlug: { $in: [...stores.keys()] } } },
    { $unwind: "$categories" },
    { $group: { _id: "$categories", count: { $sum: 1 } } },
  ]);
  const countOf = new Map(counts.map((row) => [row._id, row.count]));
  return CATEGORY_SLUGS.map((slug) =>
    toCategoryDto(slug, {
      tracked: tracked.includes(slug),
      shops: shopsSelling(slug, shops),
      productCount: countOf.get(slug) ?? 0,
    }),
  );
}

/**
 * The owner's switch (CLI). On keeps the date of a category already tracked; off stops the crawl,
 * and its products keep their history. trackedBy is null either way: nobody's account added it.
 */
export async function setCategoryTracked(
  slug: CategorySlug,
  on: boolean,
  now: Date,
): Promise<{ slug: CategorySlug; trackedSince: Date | null }> {
  if (CATEGORY_CATALOG[slug].core) throw new Error(`"${slug}" is a core category, always tracked`);
  const current = await CategoryState.findById(slug).lean();
  if (on && current?.trackedSince) return { slug, trackedSince: current.trackedSince };
  const trackedSince = on ? now : null;
  await CategoryState.updateOne(
    { _id: slug },
    { $set: { trackedSince, trackedBy: null } },
    { upsert: true },
  );
  return { slug, trackedSince };
}
