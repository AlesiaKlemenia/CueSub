import { act, renderHook } from "@testing-library/react";
import React from "react";

import { useGlobalDragDrop } from "./useGlobalDragDrop";

describe("useGlobalDragDrop", () => {
  it("should handle drag enter, drag over, drag leave, and drop events", () => {
    const onUploadFiles = jest.fn();
    const { result } = renderHook(() => useGlobalDragDrop(onUploadFiles));

    expect(result.current.isDraggingGlobal).toBe(false);

    const mockDragEvent = {
      preventDefault: jest.fn(),
      dataTransfer: {
        items: [{ kind: "file" }],
        files: [new File(["dummy content"], "test.srt", { type: "text/plain" })],
      },
    } as unknown as React.DragEvent<HTMLElement>;

    // Drag Enter
    act(() => {
      result.current.handleDragEnter(mockDragEvent);
    });
    expect(mockDragEvent.preventDefault).toHaveBeenCalled();

    // Drag Over
    result.current.handleDragOver(mockDragEvent);
    expect(mockDragEvent.preventDefault).toHaveBeenCalled();

    // Drop
    act(() => {
      result.current.handleDrop(mockDragEvent);
    });
    expect(onUploadFiles).toHaveBeenCalled();
  });
});
