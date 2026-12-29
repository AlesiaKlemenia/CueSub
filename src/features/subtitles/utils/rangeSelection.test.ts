import { getRangeIds } from "./rangeSelection";

describe("getRangeIds", () => {
  const items = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

  it("returns items between anchor and target in forward order (inclusive)", () => {
    expect(getRangeIds(items, "a", "c")).toEqual(["a", "b", "c"]);
  });

  it("returns the same range for a reverse selection", () => {
    expect(getRangeIds(items, "c", "a")).toEqual(["a", "b", "c"]);
  });

  it("returns only the target when anchor equals target", () => {
    expect(getRangeIds(items, "b", "b")).toEqual(["b"]);
  });

  it("falls back to the target when anchor is not found", () => {
    expect(getRangeIds(items, "missing", "c")).toEqual(["c"]);
  });

  it("returns an empty array when target is not found", () => {
    expect(getRangeIds(items, "a", "missing")).toEqual([]);
  });

  it("returns an empty array for an empty list", () => {
    expect(getRangeIds([], "a", "b")).toEqual([]);
  });

  it("uses the passed list order (visible rows) and excludes hidden rows", () => {
    // Simulates search/filter result: [d, b], while file order also contains a and c.
    const visibleItems = [items[3]!, items[1]!];
    expect(getRangeIds(visibleItems, "d", "b")).toEqual(["d", "b"]);
  });
});
