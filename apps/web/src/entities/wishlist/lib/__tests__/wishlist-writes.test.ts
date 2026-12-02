import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { wishlistKeys } from "../../api/query-keys";
import { WISHLIST_WRITE_KEY } from "../../model/constants";
import { refetchUnlessWriting } from "../wishlist-writes";

let release = () => {};
const client = new QueryClient();

afterEach(() => {
  release();
  vi.restoreAllMocks();
});

describe("refetchUnlessWriting", () => {
  it("reads the list again when no write is on its way", () => {
    const invalidate = vi.spyOn(client, "invalidateQueries");
    refetchUnlessWriting(client);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: wishlistKeys.list });
  });

  // A refetch between two writes would show the list without the later one; the last write
  // reads the list itself once it settles
  it("leaves the list to the write that is still on its way", () => {
    const write = new MutationObserver(client, {
      mutationKey: [...WISHLIST_WRITE_KEY, "toggle"],
      mutationFn: () => new Promise<void>((resolve) => (release = resolve)),
    });
    void write.mutate();
    const invalidate = vi.spyOn(client, "invalidateQueries");

    refetchUnlessWriting(client);

    expect(invalidate).not.toHaveBeenCalled();
  });
});
