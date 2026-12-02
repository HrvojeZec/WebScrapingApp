import type {
  PendingLinksDto,
  ProductLinkResponse,
  WishlistDto,
  WishlistItemBody,
  WishlistItemDto,
  WishlistItemResponse,
} from "@storeseeker/shared";
import { API_ROUTES } from "@/shared/api/api-routes";
import { baseApi } from "@/shared/api/base-api";

export const fetchWishlist = (): Promise<WishlistDto> =>
  baseApi.get<WishlistDto>(API_ROUTES.wishlist);

/** Adds the product, or changes its target price; without `targetPriceCents` the target stays. */
export const saveWishlistItem = async (
  productId: string,
  body: WishlistItemBody = {},
): Promise<WishlistItemDto> =>
  (await baseApi.put<WishlistItemResponse>(API_ROUTES.wishlistItem(productId), body)).item;

export const removeWishlistItem = (productId: string): Promise<void> =>
  baseApi.delete<void>(API_ROUTES.wishlistItem(productId));

/** The item at once when the product is known, otherwise the job the worker will read it in. */
export const addProductLink = (url: string): Promise<ProductLinkResponse> =>
  baseApi.post<ProductLinkResponse>(API_ROUTES.wishlistLinks, { url });

export const fetchPendingLinks = (): Promise<PendingLinksDto> =>
  baseApi.get<PendingLinksDto>(API_ROUTES.wishlistPendingLinks);

/** Removes a failed or still queued link; a running one stays. */
export const dismissLinkJob = (jobId: string): Promise<void> =>
  baseApi.delete<void>(API_ROUTES.wishlistLink(jobId));
