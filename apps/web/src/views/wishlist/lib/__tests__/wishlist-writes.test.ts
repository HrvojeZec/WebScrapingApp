import type { ProductDto, WishlistDto, WishlistItemDto } from "@storeseeker/shared";
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { wishlistKeys } from "@/entities/wishlist/api/query-keys";
import { QUERY_DEFAULTS } from "@/shared/api/query-client";
import { toggleWishlistMutation } from "@/features/toggle-wishlist/lib/toggle-wishlist-mutation";
import { setTargetPriceMutation } from "@/features/set-target-price/lib/set-target-price-mutation";

// Both features write one list; the test runs their mutations the way the hooks do, without React
const api = vi.hoisted(() => ({
  calls: [] as string[],
  pending: [] as { resolve: (value?: unknown) => void }[],
}));

vi.mock("@/entities/wishlist/api/wishlist.api", () => {
  const call = (name: string, value: unknown) => {
    api.calls.push(name);
    return new Promise((resolve) => api.pending.push({ resolve: () => resolve(value) }));
  };
  return {
    fetchWishlist: vi.fn(),
    saveWishlistItem: (id: string, body: { targetPriceCents?: number | null } = {}) =>
      call(`PUT ${id} ${JSON.stringify(body)}`, item(id, body.targetPriceCents ?? null)),
    removeWishlistItem: (id: string) => call(`DELETE ${id}`, undefined),
  };
});
vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));

function product(id: string): ProductDto {
  return {
    id,
    storeSlug: "demo-a",
    storeName: "Demo trgovina A",
    title: id,
    url: `https://example.com/${id}`,
    imageUrl: null,
    priceCents: 100000,
    regularPriceCents: null,
    discountPercent: 0,
    currency: "EUR",
    available: true,
    categories: ["mobiteli"],
    lastSeenAt: "2026-12-01T10:00:00Z",
  };
}

function item(id: string, targetPriceCents: number | null): WishlistItemDto {
  return {
    product: product(id),
    targetPriceCents,
    addedPriceCents: 100000,
    addedAt: "2026-12-01T10:00:00Z",
    source: "search",
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

let client: QueryClient;
const run = <V>(options: object, variables: V) =>
  void new MutationObserver(client, options as never).mutate(variables as never).catch(() => {});
const ids = () =>
  client.getQueryData<WishlistDto>(wishlistKeys.list)?.items.map((i) => i.product.id);

beforeEach(() => {
  api.calls.length = 0;
  api.pending.length = 0;
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  client.setQueryData<WishlistDto>(wishlistKeys.list, {
    items: [item("a", null), item("b", null)],
    max: 20,
  });
});

describe("wishlist writes", () => {
  // Leaving the target field for "Makni" saves the target first; a PUT after the DELETE would
  // put the product back on the server
  it("reach the API in the order they were made, the removal after the target", async () => {
    run(setTargetPriceMutation(client), { productId: "a", targetPriceCents: 50000 });
    run(toggleWishlistMutation(client), { product: product("a"), add: false });
    await flush();
    expect(api.calls).toEqual(['PUT a {"targetPriceCents":50000}']);

    api.pending.shift()!.resolve();
    await flush();
    expect(api.calls).toEqual(['PUT a {"targetPriceCents":50000}', "DELETE a"]);
  });

  it("do not bring back a removed row when the target's answer comes in after the removal", async () => {
    run(setTargetPriceMutation(client), { productId: "a", targetPriceCents: 50000 });
    run(toggleWishlistMutation(client), { product: product("a"), add: false });
    await flush();
    expect(ids()).toEqual(["b"]);

    while (api.pending.length) {
      api.pending.shift()!.resolve();
      await flush();
    }
    expect(ids()).toEqual(["b"]);
  });

  it("still show a heart's change at once while an earlier write is on its way", async () => {
    run(toggleWishlistMutation(client), { product: product("c"), add: true });
    run(toggleWishlistMutation(client), { product: product("b"), add: false });
    await flush();
    expect(ids()).toEqual(["c", "a"]);
  });

  it("save two targets of one field in the order they were typed", async () => {
    run(setTargetPriceMutation(client), { productId: "a", targetPriceCents: 50000 });
    run(setTargetPriceMutation(client), { productId: "a", targetPriceCents: null });
    await flush();
    expect(api.calls).toHaveLength(1);
    api.pending.shift()!.resolve();
    await flush();
    api.pending.shift()!.resolve();
    await flush();
    expect(api.calls).toEqual([
      'PUT a {"targetPriceCents":50000}',
      'PUT a {"targetPriceCents":null}',
    ]);
    expect(
      client.getQueryData<WishlistDto>(wishlistKeys.list)?.items[0]?.targetPriceCents,
    ).toBeNull();
  });
});
