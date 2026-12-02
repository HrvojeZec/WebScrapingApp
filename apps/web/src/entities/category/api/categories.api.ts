import type { CategoryDto, CategorySlug, TrackCategoryResponse } from "@storeseeker/shared";
import { API_ROUTES } from "@/shared/api/api-routes";
import { baseApi } from "@/shared/api/base-api";

export const getCategories = () => baseApi.get<CategoryDto[]>(API_ROUTES.categories);

export const trackCategory = (slug: CategorySlug) =>
  baseApi.post<TrackCategoryResponse>(API_ROUTES.trackCategory(slug));
