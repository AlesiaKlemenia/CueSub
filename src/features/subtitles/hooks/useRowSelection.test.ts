import { act, renderHook } from "@testing-library/react";
import { type SubtitleFile, type SubtitleItem } from "@types";
import { type MouseEvent } from "react";

import { useRowSelection } from "./useRowSelection";

describe("useRowSelection", () => {
  const mockItems: SubtitleItem[] = [
    {
      id: "1",
      index: 1,
      startTime: "00:00:01",
      endTime: "00:00:02",
      content: "First",
      style: "",
      actor: "",
      effect: "",
      status: "normal",
      manualDecision: "none",
    },
    {
      id: "2",
      index: 2,
      startTime: "00:00:03",
      endTime: "00:00:04",
      content: "Second",
      style: "",
      actor: "",
      effect: "",
      status: "normal",
      manualDecision: "none",
    },
    {
      id: "3",
      index: 3,
      startTime: "00:00:05",
      endTime: "00:00:06",
      content: "Third",
      style: "",
      actor: "",
      effect: "",
      status: "normal",
      manualDecision: "none",
    },
  ];

  const mockFile: SubtitleFile = {
    id: "f1",
    name: "test.srt",
    encoding: "utf-8",
    items: mockItems,
  };

  it("selects a single row on simple click", () => {
    const { result } = renderHook(() => useRowSelection(mockFile));

    act(() => {
      result.current.handleRowMouseDown(mockItems[0]!, { button: 0 } as MouseEvent);
    });

    expect(result.current.selectedItemId).toBe("1");
    expect(result.current.selectedItemIds).toEqual(["1"]);
    expect(result.current.anchorItemId).toBe("1");
  });

  it("selects range using Shift-click with custom visibleItemsList", () => {
    const { result } = renderHook(() => useRowSelection(mockFile));

    // Reverse sorted visible items order: [3, 2, 1]
    const visibleItems = [mockItems[2]!, mockItems[1]!, mockItems[0]!];

    // Click item 3 first
    act(() => {
      result.current.handleRowMouseDown(
        visibleItems[0]!,
        { button: 0 } as MouseEvent,
        visibleItems
      );
    });

    // Shift-click item 2 (next in visible order)
    act(() => {
      result.current.handleRowMouseDown(
        visibleItems[1]!,
        { button: 0, shiftKey: true } as MouseEvent,
        visibleItems
      );
    });

    expect(result.current.selectedItemId).toBe("2");
    expect(result.current.selectedItemIds).toEqual(["3", "2"]);
  });

  it("selects only visible rows with Shift-click after filtering out a middle row", () => {
    const { result } = renderHook(() => useRowSelection(mockFile));
    // Visible rows after search/filter: [3, 1] (row 2 is hidden).
    const visibleItems = [mockItems[2]!, mockItems[0]!];

    act(() => {
      result.current.handleRowMouseDown(
        visibleItems[0]!,
        { button: 0 } as MouseEvent,
        visibleItems
      );
    });
    act(() => {
      result.current.handleRowMouseDown(
        visibleItems[1]!,
        { button: 0, shiftKey: true } as MouseEvent,
        visibleItems
      );
    });

    expect(result.current.selectedItemId).toBe("1");
    expect(result.current.selectedItemIds).toEqual(["3", "1"]);
  });

  it("selects only the clicked row when the anchor is hidden from visible rows", () => {
    const { result } = renderHook(() => useRowSelection(mockFile));
    const visibleItems = [mockItems[2]!, mockItems[0]!];

    act(() => {
      // First click anchors on row 2, which is then hidden by the filter.
      result.current.handleRowMouseDown(mockItems[1]!, { button: 0 } as MouseEvent, mockItems);
    });
    act(() => {
      result.current.handleRowMouseDown(
        visibleItems[0]!,
        { button: 0, shiftKey: true } as MouseEvent,
        visibleItems
      );
    });

    expect(result.current.selectedItemId).toBe("3");
    expect(result.current.selectedItemIds).toEqual(["3"]);
  });
});
