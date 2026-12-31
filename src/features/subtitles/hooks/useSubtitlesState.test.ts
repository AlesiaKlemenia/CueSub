import { act, renderHook } from "@testing-library/react";

import { useSubtitlesState } from "./useSubtitlesState";

const makeSrtFile = (name: string, contents: string[]): File => {
  const blocks = contents.map((content, index) => {
    const seconds = String(index + 1).padStart(2, "0");
    return `${index + 1}\n00:00:${seconds},000 --> 00:00:${seconds},500\n${content}`;
  });
  return new File([`${blocks.join("\n\n")}\n`], name, { type: "text/plain" });
};

type StateResult = { current: ReturnType<typeof useSubtitlesState> };

const uploadSrt = async (
  result: StateResult,
  files: Array<{ name: string; contents: string[] }>
): Promise<void> => {
  const fileObjects = files.map(({ name, contents }) => makeSrtFile(name, contents));
  await act(async () => {
    result.current.handleUploadFiles(fileObjects as unknown as FileList);
    await new Promise((resolve) => setTimeout(resolve, 40));
  });
};

describe("useSubtitlesState manual decisions lifecycle", () => {
  it("persists manual decisions when a file is deleted", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [
      { name: "file1.srt", contents: ["sample line"] },
      { name: "file2.srt", contents: ["other line"] },
    ]);

    const file1Id = result.current.files[0]!.id;
    const file2Id = result.current.files[1]!.id;
    const itemId = result.current.files[0]!.items[0]!.id;

    act(() => {
      result.current.handleConfirmRow(itemId);
    });

    act(() => {
      result.current.handleDeleteFile(file1Id);
    });

    expect(result.current.files).toHaveLength(1);
    expect(result.current.files[0]!.id).toBe(file2Id);
  });

  it("persists manual decisions when switching files", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [
      { name: "file1.srt", contents: ["sample line"] },
      { name: "file2.srt", contents: ["other line"] },
    ]);

    const file2Id = result.current.files[1]!.id;
    const itemId = result.current.files[0]!.items[0]!.id;

    act(() => {
      result.current.handleToggleStatus(itemId);
    });

    act(() => {
      result.current.handleSwitchFile(file2Id);
    });

    expect(result.current.activeFileId).toBe(file2Id);
    expect(result.current.files[0]!.items[0]!.status).toBe("confirmed_sign");
    expect(result.current.files[0]!.items[0]!.manualDecision).toBe("confirmed_sign");
  });

  it("keeps manual mark after switching files", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [
      { name: "file1.srt", contents: ["sample line"] },
      { name: "file2.srt", contents: ["other line"] },
    ]);

    const file1Id = result.current.files[0]!.id;
    const file2Id = result.current.files[1]!.id;
    const itemId = result.current.files[0]!.items[0]!.id;

    act(() => {
      result.current.handleToggleStatus(itemId);
    });
    expect(result.current.activeFile!.items[0]!.status).toBe("confirmed_sign");

    act(() => {
      result.current.handleSwitchFile(file2Id);
    });
    expect(result.current.activeFileId).toBe(file2Id);
    act(() => {
      result.current.handleSwitchFile(file1Id);
    });
    expect(result.current.activeFileId).toBe(file1Id);
    expect(result.current.activeFile!.items[0]!.status).toBe("confirmed_sign");
    expect(result.current.activeFile!.items[0]!.manualDecision).toBe("confirmed_sign");
  });

  it("handleSaveEditor changes only the source item even when multiple rows are selected", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [{ name: "file1.srt", contents: ["hello", "world"] }]);

    const [item1, item2] = result.current.files[0]!.items;
    act(() => {
      result.current.setSelectedItemId(item1!.id);
      result.current.setSelectedItemIds([item1!.id, item2!.id]);
    });

    act(() => {
      result.current.handleSaveEditor(item1!.id, { content: "changed" });
    });

    expect(result.current.activeFile!.items[0]!.content).toBe("changed");
    expect(result.current.activeFile!.items[1]!.content).toBe("world");
  });

  it("handleClearTags clears tags only on selected items", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [
      { name: "file1.srt", contents: ["<i>One</i>", "<b>Two</b>", "<u>Three</u>"] },
    ]);

    const [item1, item2, item3] = result.current.files[0]!.items;
    act(() => {
      result.current.setSelectedItemId(item1!.id);
      result.current.setSelectedItemIds([item1!.id, item2!.id]);
    });

    act(() => {
      result.current.handleClearTags();
    });

    expect(result.current.activeFile?.items.map((i) => i.content)).toEqual([
      "One",
      "Two",
      "<u>Three</u>",
    ]);
    expect(item3).toBeDefined();
  });

  it("handleClearTags without selection clears tags only on the active item", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [{ name: "file1.srt", contents: ["<i>One</i>", "<b>Two</b>"] }]);

    const [item1] = result.current.files[0]!.items;
    act(() => {
      result.current.setSelectedItemId(item1!.id);
      result.current.setSelectedItemIds([]);
    });

    act(() => {
      result.current.handleClearTags();
    });

    expect(result.current.activeFile?.items.map((i) => i.content)).toEqual(["One", "<b>Two</b>"]);
  });

  it("handleClearTags without selection and active item is a no-op", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [{ name: "file1.srt", contents: ["<i>One</i>"] }]);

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

  it("should clear all files and reset activeFileId on handleClearAllFiles", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [
      { name: "file1.srt", contents: ["sample line"] },
      { name: "file2.srt", contents: ["other line"] },
    ]);

    const itemId = result.current.files[0]!.items[0]!.id;
    act(() => {
      result.current.handleToggleStatus(itemId);
    });

    act(() => {
      result.current.handleClearAllFiles();
    });

    expect(result.current.files).toHaveLength(0);
    expect(result.current.activeFileId).toBeNull();
  });

  it("keeps state consistent when handleUploadFiles is invoked after a manual decision", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [{ name: "file1.srt", contents: ["sample line"] }]);

    const itemId = result.current.files[0]!.items[0]!.id;
    act(() => {
      result.current.handleToggleStatus(itemId);
    });

    await uploadSrt(result, [{ name: "newfile.srt", contents: ["New Line"] }]);

    expect(result.current.files).toHaveLength(2);
    expect(result.current.files[0]!.items[0]!.status).toBe("confirmed_sign");
  });
});

describe("useSubtitlesState undo/redo and selection sync", () => {
  it("exposes canUndo/canRedo and undoes/redoes a status step", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [{ name: "file1.srt", contents: ["hello"] }]);
    const itemId = result.current.files[0]!.items[0]!.id;
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);

    act(() => {
      result.current.handleToggleStatus(itemId);
    });
    expect(result.current.activeFile!.items[0]!.status).toBe("confirmed_sign");
    expect(result.current.canRedo).toBe(false);

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.activeFile!.items[0]!.status).toBe("normal");
    expect(result.current.canRedo).toBe(true);
    expect(result.current.historyRevision).toBe(1);

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.activeFile!.items[0]!.status).toBe("confirmed_sign");
    expect(result.current.canRedo).toBe(false);
    expect(result.current.historyRevision).toBe(2);

    // Undoing past the status step removes the upload batch.
    act(() => {
      result.current.handleUndo();
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
    expect(result.current.activeFileId).toBeNull();
  });

  it("keeps existing selection rows and the active row across undo and redo", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [{ name: "file1.srt", contents: ["hello", "world"] }]);
    const [item1, item2] = result.current.files[0]!.items;

    act(() => {
      result.current.setSelectedItemId(item2!.id);
      result.current.setSelectedItemIds([item1!.id, item2!.id]);
      result.current.setAnchorItemId(item1!.id);
    });
    act(() => {
      result.current.handleToggleStatus(item1!.id);
    });
    expect(result.current.activeFile!.items.map((item) => item.status)).toEqual([
      "confirmed_sign",
      "confirmed_sign",
    ]);

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.activeFile!.items.map((item) => item.status)).toEqual([
      "normal",
      "normal",
    ]);
    expect(result.current.selectedItemIds).toEqual([item1!.id, item2!.id]);
    expect(result.current.selectedItemId).toBe(item2!.id);
    expect(result.current.anchorItemId).toBe(item1!.id);

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.activeFile!.items.map((item) => item.status)).toEqual([
      "confirmed_sign",
      "confirmed_sign",
    ]);
    expect(result.current.selectedItemIds).toEqual([item1!.id, item2!.id]);
    expect(result.current.selectedItemId).toBe(item2!.id);
    expect(result.current.anchorItemId).toBe(item1!.id);
  });

  it("clears stale selection when undoing an uploaded file and restores a valid active row on redo", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [{ name: "file1.srt", contents: ["hello", "world"] }]);
    const [item1, item2] = result.current.files[0]!.items;

    act(() => {
      result.current.setSelectedItemId(item2!.id);
      result.current.setSelectedItemIds([item1!.id, item2!.id]);
      result.current.setAnchorItemId(item1!.id);
    });

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
    expect(result.current.activeFileId).toBeNull();
    expect(result.current.selectedItemIds).toEqual([]);
    expect(result.current.selectedItemId).toBeNull();
    expect(result.current.anchorItemId).toBeNull();

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files).toHaveLength(1);
    expect(result.current.activeFileId).toBe(result.current.files[0]!.id);
    expect(result.current.selectedItemIds).toEqual([]);
    expect(result.current.selectedItemId).toBe(item1!.id);
    expect(result.current.anchorItemId).toBeNull();
  });

  it("keeps the active row when undo happens after a prior row disappeared from selection", async () => {
    const { result } = renderHook(() => useSubtitlesState());

    await uploadSrt(result, [{ name: "file1.srt", contents: ["hello", "world"] }]);
    const [item1] = result.current.files[0]!.items;

    act(() => {
      result.current.setSelectedItemId("ghost-item");
      result.current.setSelectedItemIds(["ghost-1", item1!.id, "ghost-2"]);
      result.current.setAnchorItemId("ghost-1");
    });

    act(() => {
      result.current.handleToggleStatus(item1!.id);
    });
    act(() => {
      result.current.handleUndo();
    });

    expect(result.current.selectedItemIds).toEqual([item1!.id]);
    // Active row was missing, so it falls back to the first remaining selected row.
    expect(result.current.selectedItemId).toBe(item1!.id);
    // Anchor was missing, so it is reset to the first selected row.
    expect(result.current.anchorItemId).toBe(item1!.id);
  });
});
