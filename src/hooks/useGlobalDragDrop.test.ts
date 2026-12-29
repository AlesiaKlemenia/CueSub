import { act, renderHook } from "@testing-library/react";
import type React from "react";

import { useGlobalDragDrop } from "./useGlobalDragDrop";

const createDragEvent = (overrides: Record<string, unknown> = {}): React.DragEvent<HTMLElement> =>
  ({
    preventDefault: jest.fn(),
    relatedTarget: document.body,
    dataTransfer: {
      items: [{ kind: "file" }],
      files: [new File(["dummy content"], "test.srt", { type: "text/plain" })],
    },
    ...overrides,
  }) as unknown as React.DragEvent<HTMLElement>;

describe("useGlobalDragDrop", () => {
  it("shows the overlay on drag enter and handles drag over and drop", () => {
    const onUploadFiles = jest.fn();
    const { result } = renderHook(() => useGlobalDragDrop(onUploadFiles));

    expect(result.current.isDraggingGlobal).toBe(false);

    const enterEvent = createDragEvent();
    act(() => {
      result.current.handleDragEnter(enterEvent);
    });
    expect(enterEvent.preventDefault).toHaveBeenCalled();
    expect(result.current.isDraggingGlobal).toBe(true);

    const overEvent = createDragEvent();
    act(() => {
      result.current.handleDragOver(overEvent);
    });
    expect(overEvent.preventDefault).toHaveBeenCalled();

    const dropEvent = createDragEvent();
    act(() => {
      result.current.handleDrop(dropEvent);
    });
    expect(onUploadFiles).toHaveBeenCalledTimes(1);
    expect(result.current.isDraggingGlobal).toBe(false);
  });

  it("tracks nested drag enter/leave without going below zero", () => {
    const onUploadFiles = jest.fn();
    const { result } = renderHook(() => useGlobalDragDrop(onUploadFiles));

    // Leaving without a preceding enter must keep the counter at zero.
    act(() => {
      result.current.handleDragLeave(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(false);

    act(() => {
      result.current.handleDragEnter(createDragEvent());
      result.current.handleDragEnter(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(true);

    act(() => {
      result.current.handleDragLeave(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(true);

    act(() => {
      result.current.handleDragLeave(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(false);

    act(() => {
      result.current.handleDragEnter(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(true);

    act(() => {
      result.current.handleDragLeave(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(false);
  });

  it("resets the overlay when the pointer leaves the window (relatedTarget is null)", () => {
    const onUploadFiles = jest.fn();
    const { result } = renderHook(() => useGlobalDragDrop(onUploadFiles));

    act(() => {
      result.current.handleDragEnter(createDragEvent());
      result.current.handleDragEnter(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(true);

    act(() => {
      result.current.handleDragLeave(createDragEvent({ relatedTarget: null }));
    });
    expect(result.current.isDraggingGlobal).toBe(false);
  });

  it("resets the overlay on window dragend", () => {
    const onUploadFiles = jest.fn();
    const { result } = renderHook(() => useGlobalDragDrop(onUploadFiles));

    act(() => {
      result.current.handleDragEnter(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(true);

    act(() => {
      window.dispatchEvent(new Event("dragend"));
    });
    expect(result.current.isDraggingGlobal).toBe(false);
  });

  it("resets the overlay on a window drop without invoking upload again", () => {
    const onUploadFiles = jest.fn();
    const { result } = renderHook(() => useGlobalDragDrop(onUploadFiles));

    act(() => {
      result.current.handleDragEnter(createDragEvent());
    });
    expect(result.current.isDraggingGlobal).toBe(true);

    act(() => {
      window.dispatchEvent(new Event("drop"));
    });
    expect(result.current.isDraggingGlobal).toBe(false);
    expect(onUploadFiles).not.toHaveBeenCalled();
  });
});
