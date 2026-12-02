export const wishlistKeys = {
  list: ["wishlist"] as const,
  // Not under "wishlist": the hearts cancel and refetch that key on every write
  pendingLinks: ["wishlist-links", "pending"] as const,
};
