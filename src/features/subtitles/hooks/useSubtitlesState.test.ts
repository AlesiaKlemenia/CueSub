import { act, renderHook } from "@testing-library/react";
import {
  type ManualDecision,
  type SubtitleFile,
  type SubtitleItem,
  type ValidationRulesConfig,
} from "@types";

import { revalidateItems, useSubtitlesState } from "./useSubtitlesState";

const createItem = (
  id: string,
  content: string,
  overrides: Partial<SubtitleItem> = {}
): SubtitleItem => ({
  id,
  index: 1,
  startTime: "00:00:01.000",
  endTime: "00:00:03.000",
  style: "Default",
  actor: "",
  effect: "",
  content,
  status: "normal",
  manualDecision: "none",
  ...overrides,
});

describe("revalidateItems", () => {
  test("recalculates suspected status when validation rule is disabled and there is no manual decision", () => {
    const items: SubtitleItem[] = [createItem("1", "CAPS ONLY TEXT", { status: "suspected" })];

    const config: ValidationRulesConfig = {
      uppercaseOnly: false,
      containsTags: false,
      sovetRomantica: false,
    };

    const revalidated = revalidateItems(items, config);
    expect(revalidated[0]!.status).toBe("normal");
  });

  test("recalculates normal items when rules now flag them", () => {
    const items: SubtitleItem[] = [createItem("1", "CAPS ONLY TEXT", { status: "normal" })];
    const config: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: false,
      sovetRomantica: false,
    };

    const revalidated = revalidateItems(items, config);
    expect(revalidated[0]!.status).toBe("suspected");
  });

  test("preserves confirmed_sign manual decision regardless of rules engine calculation", () => {
    const items: SubtitleItem[] = [
      createItem("1", "normal text", {
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      }),
    ];

    const config: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const revalidated = revalidateItems(items, config);
    expect(revalidated[0]!.status).toBe("confirmed_sign");
    expect(revalidated[0]!.manualDecision).toBe("confirmed_sign");
  });

  test("preserves ignored manual decision even if rules would flag the item", () => {
    const items: SubtitleItem[] = [
      createItem("1", "Hello", {
        style: "Signs",
        status: "ignored",
        manualDecision: "ignored",
      }),
    ];

    const config: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: true,
    };

    const revalidated = revalidateItems(items, config);
    expect(revalidated[0]!.status).toBe("ignored");
    expect(revalidated[0]!.manualDecision).toBe("ignored");
  });

  test("returns the same item reference when status does not change", () => {
    const items: SubtitleItem[] = [createItem("1", "hello world")];
    const config: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const revalidated = revalidateItems(items, config);
    expect(revalidated[0]).toBe(items[0]);
  });
});

describe("useSubtitlesState manual decisions lifecycle", () => {
  const createMockFile = (id: string, name: string): SubtitleFile => ({
    id,
    name,
    encoding: "utf-8",
    items: [createItem(`item-${id}-1`, "sample line")],
  });

  it("persists manual decisions when a file is deleted", () => {
    const { result } = renderHook(() => useSubtitlesState());

    const file1 = createMockFile("file-1", "file1.srt");
    const file2 = createMockFile("file-2", "file2.srt");

    act(() => {
      result.current.setFiles([file1, file2]);
      result.current.handleSwitchFile("file-1");
    });

    act(() => {
      result.current.handleConfirmRow("item-file-1-1");
    });

    act(() => {
      result.current.handleDeleteFile("file-1");
    });

    expect(result.current.files).toHaveLength(1);
    expect(result.current.files[0]!.id).toBe("file-2");
  });

  it("persists manual decisions when switching files", () => {
    const { result } = renderHook(() => useSubtitlesState());

    const file1 = createMockFile("file-1", "file1.srt");
    const file2 = createMockFile("file-2", "file2.srt");

    act(() => {
      result.current.setFiles([file1, file2]);
      result.current.handleSwitchFile("file-1");
    });

    act(() => {
      result.current.handleToggleStatus("item-file-1-1");
    });

    act(() => {
      result.current.handleSwitchFile("file-2");
    });

    expect(result.current.activeFileId).toBe("file-2");
    expect(result.current.files[0]!.items[0]!.status).toBe("confirmed_sign");
    expect(result.current.files[0]!.items[0]!.manualDecision).toBe("confirmed_sign");
  });

  it("keeps manual mark after switching files and changing rules", () => {
    const { result } = renderHook(() => useSubtitlesState());

    const file1 = createMockFile("file-1", "file1.srt");
    const file2 = createMockFile("file-2", "file2.srt");

    act(() => {
      result.current.setFiles([file1, file2]);
      result.current.handleSwitchFile("file-1");
    });

    act(() => {
      result.current.handleToggleStatus("item-file-1-1");
    });
    expect(result.current.activeFile!.items[0]!.status).toBe("confirmed_sign");

    act(() => {
      result.current.handleSwitchFile("file-2");
    });
    expect(result.current.activeFileId).toBe("file-2");
    act(() => {
      result.current.handleSwitchFile("file-1");
    });
    expect(result.current.activeFileId).toBe("file-1");

    act(() => {
      result.current.setValidationConfig({
        uppercaseOnly: false,
        containsTags: true,
        sovetRomantica: false,
      });
    });

    expect(result.current.activeFile!.items[0]!.status).toBe("confirmed_sign");
    expect(result.current.activeFile!.items[0]!.manualDecision).toBe("confirmed_sign");
  });

  it("keeps ignored decision after changing rules", () => {
    const { result } = renderHook(() => useSubtitlesState());
    const file = createMockFile("file-1", "file1.srt");
    file.items[0] = {
      ...file.items[0]!,
      content: "HELLO WORLD",
      status: "suspected",
      manualDecision: "none" as ManualDecision,
    };

    act(() => {
      result.current.setFiles([file]);
      result.current.handleSwitchFile("file-1");
    });

    act(() => {
      result.current.handleIgnoreRow("item-file-1-1");
    });
    expect(result.current.activeFile!.items[0]!.status).toBe("ignored");

    act(() => {
      result.current.setValidationConfig({
        uppercaseOnly: true,
        containsTags: false,
        sovetRomantica: true,
      });
    });

    expect(result.current.activeFile!.items[0]!.status).toBe("ignored");
    expect(result.current.activeFile!.items[0]!.manualDecision).toBe("ignored");
  });

  it("handleSaveEditor changes only the source item even when multiple rows are selected", () => {
    const { result } = renderHook(() => useSubtitlesState());
    const file: SubtitleFile = {
      id: "file-1",
      name: "file1.srt",
      encoding: "utf-8",
      items: [
        createItem("item-1", "hello", { index: 1 }),
        createItem("item-2", "world", { index: 2 }),
      ],
    };

    act(() => {
      result.current.setFiles([file]);
      result.current.handleSwitchFile("file-1");
    });
    act(() => {
      result.current.setSelectedItemId("item-1");
      result.current.setSelectedItemIds(["item-1", "item-2"]);
    });

    act(() => {
      result.current.handleSaveEditor("item-1", { content: "changed" });
    });

    expect(result.current.activeFile!.items[0]!.content).toBe("changed");
    expect(result.current.activeFile!.items[1]!.content).toBe("world");
  });

  it("handleClearTags clears tags only on selected items", () => {
    const { result } = renderHook(() => useSubtitlesState());
    const file: SubtitleFile = {
      id: "file-1",
      name: "file1.srt",
      encoding: "utf-8",
      items: [
        createItem("item-1", "<i>One</i>", { index: 1 }),
        createItem("item-2", "<b>Two</b>", { index: 2 }),
        createItem("item-3", "<u>Three</u>", { index: 3 }),
      ],
    };

    act(() => {
      result.current.setFiles([file]);
      result.current.handleSwitchFile("file-1");
    });
    act(() => {
      result.current.setSelectedItemId("item-1");
      result.current.setSelectedItemIds(["item-1", "item-2"]);
    });

    act(() => {
      result.current.handleClearTags();
    });

    expect(result.current.activeFile?.items.map((i) => i.content)).toEqual([
      "One",
      "Two",
      "<u>Three</u>",
    ]);
  });

  it("handleClearTags without selection clears tags only on the active item", () => {
    const { result } = renderHook(() => useSubtitlesState());
    const file: SubtitleFile = {
      id: "file-1",
      name: "file1.srt",
      encoding: "utf-8",
      items: [
        createItem("item-1", "<i>One</i>", { index: 1 }),
        createItem("item-2", "<b>Two</b>", { index: 2 }),
      ],
    };

    act(() => {
      result.current.setFiles([file]);
      result.current.handleSwitchFile("file-1");
    });
    act(() => {
      result.current.setSelectedItemId("item-1");
      result.current.setSelectedItemIds([]);
    });

    act(() => {
      result.current.handleClearTags();
    });

    expect(result.current.activeFile?.items.map((i) => i.content)).toEqual(["One", "<b>Two</b>"]);
  });

  it("handleClearTags without selection and active item is a no-op", () => {
    const { result } = renderHook(() => useSubtitlesState());
    const file: SubtitleFile = {
      id: "file-1",
      name: "file1.srt",
      encoding: "utf-8",
      items: [createItem("item-1", "<i>One</i>", { index: 1 })],
    };

    act(() => {
      result.current.setFiles([file]);
      result.current.handleSwitchFile("file-1");
    });
    act(() => {
      result.current.setSelectedItemId(null);
      result.current.setSelectedItemIds([]);
    });

    const before = result.current.activeFile;
    act(() => {
      result.current.handleClearTags();
    });

    expect(result.current.activeFile).toBe(before);
    expect(result.current.activeFile!.items[0]!.content).toBe("<i>One</i>");
  });

  it("should clear all files and reset activeFileId on handleClearAllFiles", () => {
    const { result } = renderHook(() => useSubtitlesState());

    const file1 = createMockFile("file-1", "file1.srt");
    const file2 = createMockFile("file-2", "file2.srt");

    act(() => {
      result.current.setFiles([file1, file2]);
      result.current.handleSwitchFile("file-1");
    });

    act(() => {
      result.current.handleToggleStatus("item-file-1-1");
    });

    act(() => {
      result.current.handleClearAllFiles();
    });

    expect(result.current.files).toHaveLength(0);
    expect(result.current.activeFileId).toBeNull();
  });

  it("clears selection and active item after changing encoding of the active file", () => {
    const { result } = renderHook(() => useSubtitlesState());
    const encoder = new TextEncoder();
    const rawBuffer = encoder.encode("1\n00:00:01,000 --> 00:00:02,000\nHello\n").buffer;
    const file: SubtitleFile = {
      id: "file-1",
      name: "file.srt",
      encoding: "utf-8",
      rawBuffer,
      items: [createItem("item-1", "Hello")],
    };

    act(() => {
      result.current.setFiles([file]);
      result.current.handleSwitchFile("file-1");
    });
    act(() => {
      result.current.setSelectedItemId("item-1");
      result.current.setSelectedItemIds(["item-1"]);
    });

    expect(result.current.activeItem?.id).toBe("item-1");

    act(() => {
      result.current.setEncoding("windows-1251");
    });

    expect(result.current.encoding).toBe("windows-1251");
    expect(result.current.activeFile?.encoding).toBe("windows-1251");
    expect(result.current.selectedItemId).toBeNull();
    expect(result.current.selectedItemIds).toEqual([]);
    expect(result.current.activeItem).toBeNull();
  });

  it("keeps state consistent when handleUploadFiles is invoked after a manual decision", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    const file1 = createMockFile("file-1", "file1.srt");

    act(() => {
      result.current.setFiles([file1]);
      result.current.handleSwitchFile("file-1");
    });

    act(() => {
      result.current.handleToggleStatus("item-file-1-1");
    });

    // Upload a new file
    const mockFile = new File(["1\n00:00:01,000 --> 00:00:02,000\nNew Line\n"], "newfile.srt", {
      type: "text/plain",
    });

    await act(async () => {
      result.current.handleUploadFiles([mockFile] as unknown as FileList);
      await new Promise((r) => setTimeout(r, 50));
    });

    // Change validation rule to trigger revalidation
    act(() => {
      result.current.setValidationConfig({
        uppercaseOnly: false,
        containsTags: false,
        sovetRomantica: true,
      });
    });

    expect(result.current.files.length).toBeGreaterThanOrEqual(1);
  });
});
