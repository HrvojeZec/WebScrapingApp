import { useState } from "react";
import type { CategorySlug } from "@storeseeker/shared";
import { useCategories } from "@/entities/category/hooks/useCategories";
import { untrackedOffer } from "../lib/untracked-offer";

/**
 * The untracked categories to offer (see `untrackedOffer`), fixed when the catalog first loads.
 * A category added here becomes tracked when its crawl ends; without the snapshot its row, and the
 * outcome of the crawl in it, would vanish at that moment. Remount (a `key`) for a new term.
 */
export function useCategoryOffer(term?: string): CategorySlug[] | undefined {
  const { categories } = useCategories();
  const [offer, setOffer] = useState<CategorySlug[] | undefined>(undefined);
  if (offer === undefined && categories) {
    const next = untrackedOffer(term, categories);
    setOffer(next);
    return next;
  }
  return offer;
}
