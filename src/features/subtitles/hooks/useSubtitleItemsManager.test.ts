import { DEFAULT_VALIDATION_CONFIG } from "@constants";
import { act, renderHook } from "@testing-library/react";
import { SubtitleFile, SubtitleItem } from "@types";

import { useSubtitleItemsManager } from "./useSubtitleItemsManager";

describe("useSubtitleItemsManager", () => {
  const createMockItem = (
    id: string,
    content: string,
    status: SubtitleItem["status"] = "normal",
    index = 1,
    style = "Default"
  ): SubtitleItem => ({
    id,
    index,
    startTime: "00:01:00.000",
    endTime: "00:01:05.000",
    style,
    actor: "",
    effect: "",
    content,
    status,
  });

  const createMockFile = (items: SubtitleItem[]): SubtitleFile => ({
    id: "file-1",
    name: "test.srt",
    items,
    encoding: "utf-8",
  });

  it("handleToggleStatus toggles single item status", () => {
    let files: SubtitleFile[] = [
      createMockFile([createMockItem("1", "Hello"), createMockItem("2", "World")]),
    ];
    const setFiles = jest.fn((updater) => {
      files = typeof updater === "function" ? updater(files) : updater;
    });

    const { result } = renderHook(() =>
      useSubtitleItemsManager({
        activeFileId: "file-1",
        setFiles,
        validationConfig: DEFAULT_VALIDATION_CONFIG,
      })
    );

    act(() => {
      result.current.handleToggleStatus("1", ["1"]);
    });

    expect(setFiles).toHaveBeenCalled();
    expect(files[0].items[0].status).toBe("confirmed_sign");
  });

  it("handleConfirmRow updates suspected item to confirmed_sign", () => {
    let files: SubtitleFile[] = [createMockFile([createMockItem("1", "Hello", "suspected")])];
    const setFiles = jest.fn((updater) => {
      files = typeof updater === "function" ? updater(files) : updater;
    });

    const { result } = renderHook(() =>
      useSubtitleItemsManager({
        activeFileId: "file-1",
        setFiles,
        validationConfig: DEFAULT_VALIDATION_CONFIG,
      })
    );

    act(() => {
      result.current.handleConfirmRow("1", ["1"]);
    });

    expect(files[0].items[0].status).toBe("confirmed_sign");
  });

  it("handleIgnoreRow updates status to normal", () => {
    let files: SubtitleFile[] = [createMockFile([createMockItem("1", "Hello", "confirmed_sign")])];
    const setFiles = jest.fn((updater) => {
      files = typeof updater === "function" ? updater(files) : updater;
    });

    const { result } = renderHook(() =>
      useSubtitleItemsManager({
        activeFileId: "file-1",
        setFiles,
        validationConfig: DEFAULT_VALIDATION_CONFIG,
      })
    );

    act(() => {
      result.current.handleIgnoreRow("1", ["1"]);
    });

    expect(files[0].items[0].status).toBe("normal");
  });

  it("handleSaveEditor updates changed fields on selected items type-safely", () => {
    const originalItem = createMockItem("1", "Hello world");
    let files: SubtitleFile[] = [createMockFile([originalItem])];
    const setFiles = jest.fn((updater) => {
      files = typeof updater === "function" ? updater(files) : updater;
    });

    const { result } = renderHook(() =>
      useSubtitleItemsManager({
        activeFileId: "file-1",
        setFiles,
        validationConfig: DEFAULT_VALIDATION_CONFIG,
      })
    );

    const updatedItem: SubtitleItem = {
      ...originalItem,
      content: "NEW SIGN TEXT",
      style: "Sign",
      actor: "Narrator",
    };

    act(() => {
      result.current.handleSaveEditor(updatedItem, originalItem, ["1"]);
    });

    expect(files[0].items[0].content).toBe("NEW SIGN TEXT");
    expect(files[0].items[0].style).toBe("Sign");
    expect(files[0].items[0].actor).toBe("Narrator");
    expect(files[0].items[0].status).toBe("confirmed_sign");
  });
});
