import { act, renderHook } from "@testing-library/react";
import { type SubtitleFile } from "@types";
import { createElement, type ReactElement, type ReactNode, StrictMode } from "react";

import { useFileStore } from "./useFileStore";

const StrictModeWrapper = ({ children }: { children: ReactNode }): ReactElement =>
  createElement(StrictMode, null, children);

const createFile = (id: string): SubtitleFile => ({
  id,
  name: `${id}.srt`,
  items: [],
});

describe("useFileStore - file actions and selection reset", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("resets selection once when deleting the active file in StrictMode", () => {
    const onResetSelection = jest.fn();
    const { result } = renderHook(() => useFileStore(onResetSelection), {
      wrapper: StrictModeWrapper,
    });

    act(() => {
      result.current.setFiles([createFile("f-1"), createFile("f-2")]);
      result.current.setActiveFileId("f-1");
    });
    onResetSelection.mockClear();

    act(() => {
      result.current.handleDeleteFile("f-1");
    });

    expect(result.current.files.map((file) => file.id)).toEqual(["f-2"]);
    expect(result.current.activeFileId).toBe("f-2");
    expect(onResetSelection).toHaveBeenCalledTimes(1);
  });

  it("does not reset selection when deleting a non-active file", () => {
    const onResetSelection = jest.fn();
    const { result } = renderHook(() => useFileStore(onResetSelection));

    act(() => {
      result.current.setFiles([createFile("f-1"), createFile("f-2")]);
      result.current.setActiveFileId("f-1");
    });
    onResetSelection.mockClear();

    act(() => {
      result.current.handleDeleteFile("f-2");
    });

    expect(result.current.files.map((file) => file.id)).toEqual(["f-1"]);
    expect(result.current.activeFileId).toBe("f-1");
    expect(onResetSelection).not.toHaveBeenCalled();
  });

  it("resets selection when clearing all files in StrictMode", () => {
    const onResetSelection = jest.fn();
    const { result } = renderHook(() => useFileStore(onResetSelection), {
      wrapper: StrictModeWrapper,
    });

    act(() => {
      result.current.setFiles([createFile("f-1")]);
      result.current.setActiveFileId("f-1");
    });
    onResetSelection.mockClear();

    act(() => {
      result.current.handleClearAllFiles();
    });

    expect(result.current.files).toEqual([]);
    expect(result.current.activeFileId).toBeNull();
    expect(onResetSelection).toHaveBeenCalledTimes(1);
  });
});
