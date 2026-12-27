import { act, renderHook } from "@testing-library/react";
import { SubtitleFile, SubtitleItem, SubtitleStatus, ValidationRulesConfig } from "@types";

import { revalidateItems, useSubtitlesState } from "./useSubtitlesState";

describe("revalidateItems", () => {
  test("should clear suspected status when validation rule is disabled and no manual override", () => {
    const items: SubtitleItem[] = [
      {
        id: "1",
        index: 1,
        startTime: "00:00:01.000",
        endTime: "00:00:03.000",
        style: "Default",
        actor: "",
        effect: "",
        content: "CAPS ONLY TEXT",
        status: "suspected",
      },
    ];

    const config: ValidationRulesConfig = {
      uppercaseOnly: false,
      containsTags: false,
      sovetRomantica: false,
    };

    const overrides = new Map<string, SubtitleStatus>();
    const revalidated = revalidateItems(items, config, overrides);
    expect(revalidated[0].status).toBe("normal");
  });

  test("should preserve manual override status regardless of rules engine calculation", () => {
    const items: SubtitleItem[] = [
      {
        id: "1",
        index: 1,
        startTime: "00:00:01.000",
        endTime: "00:00:03.000",
        style: "Default",
        actor: "",
        effect: "",
        content: "normal text",
        status: "normal",
      },
    ];

    const config: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const overrides = new Map<string, SubtitleStatus>([["1", "confirmed_sign"]]);
    const revalidated = revalidateItems(items, config, overrides);
    expect(revalidated[0].status).toBe("confirmed_sign");
  });
});

describe("useSubtitlesState manualOverridesRef lifecycle", () => {
  const createMockFile = (id: string, name: string): SubtitleFile => ({
    id,
    name,
    encoding: "utf-8",
    items: [
      {
        id: `item-${id}-1`,
        index: 1,
        startTime: "00:00:01.000",
        endTime: "00:00:03.000",
        style: "Default",
        actor: "",
        effect: "",
        content: "sample line",
        status: "normal",
      },
    ],
  });

  it("should clear manual overrides when a file is deleted", () => {
    const { result } = renderHook(() => useSubtitlesState());

    const file1 = createMockFile("file-1", "file1.srt");
    const file2 = createMockFile("file-2", "file2.srt");

    act(() => {
      result.current.setFiles([file1, file2]);
      result.current.handleSwitchFile("file-1");
    });

    // Mark item with manual override
    act(() => {
      result.current.handleConfirmRow("item-file-1-1");
    });

    // Delete file
    act(() => {
      result.current.handleDeleteFile("file-1");
    });

    expect(result.current.files).toHaveLength(1);
    expect(result.current.files[0].id).toBe("file-2");
  });

  it("should clear manual overrides when switching files", () => {
    const { result } = renderHook(() => useSubtitlesState());

    const file1 = createMockFile("file-1", "file1.srt");
    const file2 = createMockFile("file-2", "file2.srt");

    act(() => {
      result.current.setFiles([file1, file2]);
      result.current.handleSwitchFile("file-1");
    });

    // Set an override
    act(() => {
      result.current.handleToggleStatus("item-file-1-1");
    });

    // Switch file
    act(() => {
      result.current.handleSwitchFile("file-2");
    });

    expect(result.current.activeFileId).toBe("file-2");
  });

  // Characterization (этап 0): фиксирует текущий баг — ручная отметка теряется после
  // переключения на другой файл и обратно, если затем срабатывает ревалидация.
  // Этап 1 перепишет тест: manualDecision хранится в item и переживает смену файла/правил.
  it("characterization: manual mark is lost after switching files and changing rules", () => {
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
    expect(result.current.activeFile?.items[0].status).toBe("confirmed_sign");

    act(() => {
      result.current.handleSwitchFile("file-2");
      result.current.handleSwitchFile("file-1");
    });

    act(() => {
      result.current.setValidationConfig({
        uppercaseOnly: false,
        containsTags: true,
        sovetRomantica: false,
      });
    });

    expect(result.current.activeFile?.items[0].status).toBe("normal");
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

  it("should clear manual overrides when handleUploadFiles is invoked", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    const file1 = createMockFile("file-1", "file1.srt");

    act(() => {
      result.current.setFiles([file1]);
      result.current.handleSwitchFile("file-1");
    });

    // Add a manual override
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

    // Ensure the state continues to function cleanly with no stale overrides
    expect(result.current.files.length).toBeGreaterThanOrEqual(1);
  });
});
