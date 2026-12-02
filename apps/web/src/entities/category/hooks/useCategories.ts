import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { CORE_CATEGORY_SLUGS, type CategorySlug } from "@storeseeker/shared";
import { categoriesQuery } from "../api/queries";

const CORE: readonly CategorySlug[] = CORE_CATEGORY_SLUGS;

/**
 * The catalog with what is tracked. Until it loads, or when the API is down, `tracked` is the core
 * five, which are always crawled, so filters and the refresh scope never wait for it.
 */
export function useCategories() {
  const query = useQuery(categoriesQuery());
  const categories = query.data;
  const tracked = useMemo(
    () =>
      categories
        ? categories.filter((category) => category.tracked).map((category) => category.slug)
        : CORE,
    [categories],
  );
  return { categories, tracked, isError: query.isError };
}
