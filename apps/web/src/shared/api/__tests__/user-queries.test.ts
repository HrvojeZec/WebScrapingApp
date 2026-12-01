import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { removeUserQueries, USER_SCOPE } from "../user-queries";

describe("removeUserQueries", () => {
  it("drops the queries tied to the account and keeps the rest", async () => {
    const client = new QueryClient();
    await client.prefetchQuery({
      queryKey: ["wishlist"],
      queryFn: () => ["p1"],
      meta: USER_SCOPE,
    });
    await client.prefetchQuery({ queryKey: ["products"], queryFn: () => ["p1", "p2"] });

    removeUserQueries(client);

    expect(client.getQueryData(["wishlist"])).toBeUndefined();
    expect(client.getQueryData(["products"])).toEqual(["p1", "p2"]);
  });
});
