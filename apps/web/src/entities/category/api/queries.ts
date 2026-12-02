import { queryOptions } from "@tanstack/react-query";
import { CATEGORIES_STALE_MS } from "../model/constants";
import { getCategories } from "./categories.api";
import { categoryKeys } from "./query-keys";

export const categoriesQuery = () =>
  queryOptions({
    queryKey: categoryKeys.all,
    queryFn: getCategories,
    staleTime: CATEGORIES_STALE_MS,
  });
