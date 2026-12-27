import { fireEvent, renderHook } from "@testing-library/react";
import { SubtitleItem } from "@types";

import { useSubtitleHotkeys } from "./useSubtitleHotkeys";

describe("useSubtitleHotkeys", () => {
  const mockItems: SubtitleItem[] = [
    {
      id: "1",
      index: 1,
      startTime: "00:00:01.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "",
      effect: "",
      content: "First line",
      status: "normal",
      manualDecision: "none",
    },
    {
      id: "2",
      index: 2,
      startTime: "00:00:02.000",
      endTime: "00:00:03.000",
      style: "Default",
      actor: "",
      effect: "",
      content: "Second line",
      status: "normal",
      manualDecision: "none",
    },
  ];

  it("should trigger export on Ctrl+E when no modal is open", () => {
    const handleExport = jest.fn();
    const handleClearAllTags = jest.fn();
    const handleToggleStatus = jest.fn();
    const setSelectedItemId = jest.fn();
    const setSelectedItemIds = jest.fn();

    renderHook(() =>
      useSubtitleHotkeys({
        itemsList: mockItems,
        selectedItemId: "1",
        anchorItemId: "1",
        handleExport,
        handleClearAllTags,
        handleToggleStatus,
        setSelectedItemId,
        setSelectedItemIds,
      })
    );

    fireEvent.keyDown(window, { key: "e", code: "KeyE", ctrlKey: true });
    expect(handleExport).toHaveBeenCalledTimes(1);
  });

  it("should NOT trigger export or other hotkeys when a modal dialog is open", () => {
    const handleExport = jest.fn();
    const handleClearAllTags = jest.fn();
    const handleToggleStatus = jest.fn();
    const setSelectedItemId = jest.fn();
    const setSelectedItemIds = jest.fn();

    // Create a mock modal dialog element in document.body
    const modalElement = document.createElement("div");
    modalElement.setAttribute("role", "dialog");
    document.body.appendChild(modalElement);

    try {
      renderHook(() =>
        useSubtitleHotkeys({
          itemsList: mockItems,
          selectedItemId: "1",
          anchorItemId: "1",
          handleExport,
          handleClearAllTags,
          handleToggleStatus,
          setSelectedItemId,
          setSelectedItemIds,
        })
      );

      // Try triggering Ctrl+E
      fireEvent.keyDown(window, { key: "e", code: "KeyE", ctrlKey: true });
      expect(handleExport).not.toHaveBeenCalled();

      // Try triggering Space (toggle status)
      fireEvent.keyDown(window, { key: " " });
      expect(handleToggleStatus).not.toHaveBeenCalled();

      // Try triggering ArrowDown
      fireEvent.keyDown(window, { key: "ArrowDown" });
      expect(setSelectedItemId).not.toHaveBeenCalled();
    } finally {
      document.body.removeChild(modalElement);
    }
  });
});
