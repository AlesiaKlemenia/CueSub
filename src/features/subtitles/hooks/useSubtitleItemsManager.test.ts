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

  // Characterization (этап 0): фиксирует текущий баг — Shift-диапазон тоггла считается
  // по порядку file.items, а не по видимым после поиска/сортировки строкам, и задевает
  // скрытые фильтром строки. Этап 5 перепишет тест под диапазон по visibleItems.
  it("characterization: Shift-toggle range is computed in file order and touches hidden rows", () => {
    const items = [
      createMockItem("A", "Alpha"),
      createMockItem("B", "Beta"),
      createMockItem("C", "Gamma"),
    ];
    let files: SubtitleFile[] = [createMockFile(items)];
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

    // Видимый список после поиска/фильтра: [C, A], скрытая строка B в него не входит.
    act(() => {
      result.current.handleToggleStatus("C", ["C"]);
    });
    act(() => {
      result.current.handleToggleStatus("A", ["C"], true);
    });

    expect(files[0].items.map((item) => item.id)).toEqual(["A", "B", "C"]);
    expect(files[0].items.map((item) => item.status)).toEqual([
      "confirmed_sign",
      "confirmed_sign",
      "confirmed_sign",
    ]);
  });

  // Characterization (этап 0): фиксирует текущий баг — «снять отметку» (CONFIRM) на
  // rule-based confirmed_sign не меняет статус. Этап 1 перепишет тест: ignored.
  it("characterization: unmark of rule-based confirmed_sign keeps confirmed_sign", () => {
    const ruleBasedSign = {
      ...createMockItem("1", "Hello", "confirmed_sign"),
      style: "Signs",
    };
    let files: SubtitleFile[] = [createMockFile([ruleBasedSign])];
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
});
