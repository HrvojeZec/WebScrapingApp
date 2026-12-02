import { describe, expect, it } from "vitest";
import { resultChrome } from "../result-chrome";

const base = { total: 0, filtered: false, term: "deco", placeholder: false };

describe("resultChrome", () => {
  it("hides filters, sort and refresh when a term finds nothing and nothing is filtered", () => {
    expect(resultChrome(base)).toEqual({ filters: false, refresh: false });
  });

  it("keeps the refresh for an empty database without a term, the one thing it can fix", () => {
    expect(resultChrome({ ...base, term: undefined })).toEqual({ filters: false, refresh: true });
  });

  it("keeps everything while filters are on, so they can be changed", () => {
    expect(resultChrome({ ...base, filtered: true })).toEqual({ filters: true, refresh: true });
  });

  it("keeps everything while the old empty page stands in for the next one", () => {
    // Clearing the last filter must not unmount the panel the user is in
    expect(resultChrome({ ...base, placeholder: true })).toEqual({ filters: true, refresh: true });
  });

  it("keeps everything while loading and when there are results", () => {
    expect(resultChrome({ ...base, total: undefined })).toEqual({ filters: true, refresh: true });
    expect(resultChrome({ ...base, total: 3 })).toEqual({ filters: true, refresh: true });
  });
});
