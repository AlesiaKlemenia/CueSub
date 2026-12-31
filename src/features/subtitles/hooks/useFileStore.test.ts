import { act, renderHook } from "@testing-library/react";
import {
  type ManualDecision,
  type SubtitleFile,
  type SubtitleItem,
  type SubtitleStatus,
} from "@types";
import { createElement, type ReactElement, type ReactNode, StrictMode } from "react";

import { HISTORY_LIMIT, useFileStore, type UseFileStoreReturn } from "./useFileStore";

const StrictModeWrapper = ({ children }: { children: ReactNode }): ReactElement =>
  createElement(StrictMode, null, children);

const createItem = (id: string, overrides: Partial<SubtitleItem> = {}): SubtitleItem => ({
  id,
  index: 1,
  startTime: "00:00:01.000",
  endTime: "00:00:02.000",
  style: "Default",
  actor: "",
  effect: "",
  content: `Line ${id}`,
  status: "normal",
  manualDecision: "none",
  ...overrides,
});

const suspectedItem = (id: string): SubtitleItem =>
  createItem(id, { content: "UPPER", status: "suspected" });

const createFile = (id: string, items: SubtitleItem[] = []): SubtitleFile => ({
  id,
  name: `${id}.srt`,
  items,
});

const withContent = (file: SubtitleFile, content: string): SubtitleFile => ({
  ...file,
  items: file.items.map((item) => ({ ...item, content })),
});

const setup = (
  wrapper?: typeof StrictModeWrapper
): { result: { current: UseFileStoreReturn }; onResetSelection: jest.Mock } => {
  const onResetSelection = jest.fn();
  const { result } = renderHook(() => useFileStore(onResetSelection), { wrapper });
  return { result, onResetSelection };
};

describe("useFileStore - file actions and selection reset", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("resets selection once when deleting the active file in StrictMode", () => {
    const { result, onResetSelection } = setup(StrictModeWrapper);

    act(() => {
      result.current.uploadBatchComplete([createFile("f-1"), createFile("f-2")]);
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
    const { result, onResetSelection } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("f-1"), createFile("f-2")]);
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
    const { result, onResetSelection } = setup(StrictModeWrapper);

    act(() => {
      result.current.uploadBatchComplete([createFile("f-1")]);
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

describe("useFileStore - history for file snapshots", () => {
  it("pushes the previous file to past and clears future on commit", () => {
    const { result } = setup();
    const file = createFile("f-1", [createItem("i-1")]);

    act(() => {
      result.current.uploadBatchComplete([file]);
    });
    // The upload batch itself is the first undoable step.
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);

    act(() => {
      result.current.commitFileChange("f-1", (current) => withContent(current, "changed"));
    });

    expect(result.current.activeFile?.items[0]?.content).toBe("changed");
    expect(result.current.canUndo).toBe(true);
    expect(result.current.historyRevision).toBe(0);

    act(() => {
      result.current.handleUndo();
    });

    expect(result.current.activeFile?.items[0]?.content).toBe("Line i-1");
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(true);
    expect(result.current.historyRevision).toBe(1);

    act(() => {
      result.current.commitFileChange("f-1", (current) => withContent(current, "new branch"));
    });

    expect(result.current.canRedo).toBe(false);
    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.activeFile?.items[0]?.content).toBe("new branch");
  });

  it("ignores no-op commits that return the same file reference", () => {
    const { result } = setup();
    const file = createFile("f-1", [createItem("i-1")]);

    act(() => {
      result.current.uploadBatchComplete([file]);
      result.current.commitFileChange("f-1", (current) => current);
    });

    // No snapshot was pushed: the next undo removes the upload batch itself.
    expect(result.current.activeFile).toBe(file);
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
  });

  it("supports a symmetric redo stack", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("f-1", [createItem("i-1")])]);
      result.current.commitFileChange("f-1", (current) => withContent(current, "v1"));
      result.current.commitFileChange("f-1", (current) => withContent(current, "v2"));
    });

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.activeFile?.items[0]?.content).toBe("v1");
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.activeFile?.items[0]?.content).toBe("v2");
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);
  });

  it("limits history depth to HISTORY_LIMIT steps, dropping the oldest entries", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("f-1", [createItem("i-1")])]);
    });

    const totalCommits = HISTORY_LIMIT + 1;
    act(() => {
      for (let index = 1; index <= totalCommits; index += 1) {
        result.current.commitFileChange("f-1", (current) => withContent(current, `v${index}`));
      }
    });

    act(() => {
      for (let index = 0; index < HISTORY_LIMIT; index += 1) {
        result.current.handleUndo();
      }
    });
    // The snapshot of v0 was dropped, so the oldest reachable state is v1.
    expect(result.current.activeFile?.items[0]?.content).toBe("v1");
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.activeFile?.items[0]?.content).toBe("v1");
  });

  it("keeps separate histories per file and preserves them across file switches", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([
        createFile("f-1", [createItem("i-1")]),
        createFile("f-2", [createItem("i-2")]),
      ]);
    });
    expect(result.current.activeFileId).toBe("f-1");

    act(() => {
      result.current.commitFileChange("f-1", (current) => withContent(current, "f1 changed"));
      result.current.handleSwitchFile("f-2");
    });

    expect(result.current.activeFileId).toBe("f-2");
    expect(result.current.canUndo).toBe(true);
    // f-2's only past entry is the shared upload batch, not f-1's edit.
    act(() => {
      result.current.commitFileChange("f-2", (current) => withContent(current, "f2 changed"));
      result.current.handleUndo();
    });
    expect(result.current.activeFile?.items[0]?.content).toBe("Line i-2");
    expect(result.current.files[0]?.items[0]?.content).toBe("f1 changed");

    act(() => {
      result.current.handleSwitchFile("f-1");
    });
    expect(result.current.canUndo).toBe(true);
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files[0]?.items[0]?.content).toBe("Line i-1");
    expect(result.current.files[1]?.items[0]?.content).toBe("Line i-2");
  });

  it("scopes undo and redo to the active file", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("f-1", [createItem("i-1")])]);
      result.current.commitFileChange("f-1", (current) => withContent(current, "changed"));
      result.current.uploadBatchComplete([createFile("f-2", [createItem("i-2")])]);
    });
    expect(result.current.activeFileId).toBe("f-2");

    // The first undo on f-2 undoes f-2's upload batch, not f-1's edit.
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["f-1"]);
    expect(result.current.activeFileId).toBe("f-1");
    expect(result.current.files[0]?.items[0]?.content).toBe("changed");

    // Redo restores f-2 and makes it active again.
    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["f-1", "f-2"]);
    expect(result.current.activeFileId).toBe("f-2");

    // f-1's edit is still undoable once f-1 becomes active again.
    act(() => {
      result.current.handleSwitchFile("f-1");
    });
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files[0]?.items[0]?.content).toBe("Line i-1");
    expect(result.current.files[1]?.items[0]?.content).toBe("Line i-2");
  });
});

describe("useFileStore - upload batches", () => {
  it("undoes and redoes an upload batch into an empty workspace", () => {
    const { result } = setup();
    const fileA = createFile("a", [createItem("ia")]);
    const fileB = createFile("b", [createItem("ib")]);

    act(() => {
      result.current.uploadBatchComplete([fileA, fileB]);
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["a", "b"]);
    expect(result.current.activeFileId).toBe("a");

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
    expect(result.current.activeFileId).toBeNull();
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["a", "b"]);
    expect(result.current.activeFileId).toBe("a");
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);

    // Undoing the batch again still works after a redo.
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
    expect(result.current.activeFileId).toBeNull();
  });

  it("restores the previously active file after undoing a batch uploaded on top of existing files", () => {
    const { result } = setup();
    const existing = createFile("existing", [createItem("ie")]);
    const batchFileA = createFile("a", [createItem("ia")]);
    const batchFileB = createFile("b", [createItem("ib")]);

    act(() => {
      result.current.uploadBatchComplete([existing]);
      result.current.uploadBatchComplete([batchFileA, batchFileB]);
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["existing", "a", "b"]);
    expect(result.current.activeFileId).toBe("a");

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["existing"]);
    expect(result.current.activeFileId).toBe("existing");
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["existing", "a", "b"]);
    expect(result.current.activeFileId).toBe("a");
  });

  it("preserves per-file histories of batch files across batch undo and redo", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("existing")]);
      result.current.uploadBatchComplete([
        createFile("a", [createItem("ia")]),
        createFile("b", [createItem("ib")]),
      ]);
    });
    // Active file is "a" (first file of the batch). Edit "a", then undo the edit.
    act(() => {
      result.current.commitFileChange("a", (current) => withContent(current, "a edited"));
    });
    act(() => {
      result.current.handleUndo();
    });
    act(() => {
      result.current.handleSwitchFile("b");
    });
    act(() => {
      result.current.commitFileChange("b", (current) => withContent(current, "b edited"));
    });
    act(() => {
      result.current.handleUndo();
    });
    act(() => {
      result.current.handleSwitchFile("a");
    });
    expect(result.current.activeFileId).toBe("a");
    expect(result.current.canUndo).toBe(true);

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["existing"]);
    expect(result.current.activeFileId).toBe("existing");
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["existing", "a", "b"]);
    expect(result.current.activeFileId).toBe("a");
    expect(result.current.canRedo).toBe(true);
    expect(result.current.canUndo).toBe(true);

    // Redo restores the future (the undone edit) and past (the batch entry).
    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files.find((file) => file.id === "a")?.items[0]?.content).toBe(
      "a edited"
    );
    expect(result.current.files.find((file) => file.id === "b")?.items[0]?.content).toBe("Line ib");
    expect(result.current.canRedo).toBe(false);

    act(() => {
      result.current.handleSwitchFile("b");
    });
    expect(result.current.canRedo).toBe(true);
    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files.find((file) => file.id === "b")?.items[0]?.content).toBe(
      "b edited"
    );
  });

  it("does not restore a file manually deleted before the batch was undone", () => {
    const { result } = setup();
    const existing = createFile("existing");
    const fileA = createFile("a", [createItem("ia")]);
    const fileB = createFile("b", [createItem("ib")]);

    act(() => {
      result.current.uploadBatchComplete([existing]);
      result.current.uploadBatchComplete([fileA, fileB]);
      result.current.handleDeleteFile("b");
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["existing", "a"]);

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["existing"]);
    expect(result.current.activeFileId).toBe("existing");

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["existing", "a"]);
    expect(result.current.activeFileId).toBe("a");
  });

  it("clears pending redo of an undone upload batch on clear-all", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("a", [createItem("ia")])]);
    });
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.handleClearAllFiles();
    });
    expect(result.current.canRedo).toBe(false);
    expect(result.current.canUndo).toBe(false);

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files).toEqual([]);
  });

  it("clears the pending upload redo when a new upload batch completes", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("a", [createItem("ia")])]);
    });
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.uploadBatchComplete([createFile("b", [createItem("ib")])]);
    });
    expect(result.current.canRedo).toBe(false);
    expect(result.current.activeFileId).toBe("b");
  });
});

describe("useFileStore - cleanup on delete and clear", () => {
  it("clears the deleted file's history, keeps the other file's history and never restores the deleted file", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([
        createFile("f-1", [createItem("i-1")]),
        createFile("f-2", [createItem("i-2")]),
      ]);
      result.current.commitFileChange("f-1", (current) => withContent(current, "f1 v1"));
      result.current.handleSwitchFile("f-2");
      result.current.commitFileChange("f-2", (current) => withContent(current, "f2 v1"));
      result.current.handleDeleteFile("f-1");
    });

    expect(result.current.files.map((file) => file.id)).toEqual(["f-2"]);
    expect(result.current.activeFileId).toBe("f-2");
    expect(result.current.canUndo).toBe(true);

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.activeFile?.items[0]?.content).toBe("Line i-2");

    // The shared batch entry was stripped of the manually deleted file, so undoing
    // the batch removes the remaining uploaded file and redo restores only it.
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
    expect(result.current.activeFileId).toBeNull();
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.handleRedo();
    });
    expect(result.current.files.map((file) => file.id)).toEqual(["f-2"]);
    expect(result.current.activeFileId).toBe("f-2");
    expect(result.current.activeFile?.items[0]?.content).toBe("Line i-2");
  });

  it("clears files, histories and active file on CLEAR_ALL_FILES", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("f-1", [createItem("i-1")])]);
      result.current.commitFileChange("f-1", (current) => withContent(current, "changed"));
      result.current.handleClearAllFiles();
    });

    expect(result.current.files).toEqual([]);
    expect(result.current.activeFileId).toBeNull();
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
  });
});

describe("useFileStore - suspected confirmation for export", () => {
  it("records one snapshot per affected file and skips files without suspected items", () => {
    const { result } = setup();
    const fileA = createFile("a", [
      suspectedItem("a-1"),
      createItem("a-2", { status: "confirmed_sign", manualDecision: "confirmed_sign" }),
    ]);
    const fileB = createFile("b", [createItem("b-1")]);
    const fileC = createFile("c", [suspectedItem("c-1")]);

    act(() => {
      result.current.uploadBatchComplete([fileA, fileB, fileC]);
    });

    act(() => {
      result.current.confirmExportConversion();
    });

    const updatedA = result.current.files[0]!;
    const updatedB = result.current.files[1]!;
    const updatedC = result.current.files[2]!;
    expect(updatedA.items[0]).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    expect(updatedA.items[1]).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    expect(updatedB).toBe(fileB);
    expect(updatedC.items[0]).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });

    // Confirming again is a no-op because nothing is suspected anymore.
    act(() => {
      result.current.confirmExportConversion();
    });

    // Active file is "a": undo reverts only "a", leaving "c" confirmed.
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files[0]?.items[0]?.status).toBe("suspected");
    expect(result.current.files[0]?.items[0]?.manualDecision).toBe("none");
    expect(result.current.files[2]?.items[0]?.status).toBe("confirmed_sign");
    // The upload batch remains as the only earlier step for "a".
    expect(result.current.canUndo).toBe(true);
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
  });

  it("only converts explicitly targeted file ids", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([
        createFile("a", [suspectedItem("a-1")]),
        createFile("b", [suspectedItem("b-1")]),
      ]);
    });

    act(() => {
      result.current.confirmExportConversion(["b"]);
    });

    expect(result.current.files[0]?.items[0]?.status).toBe("suspected");
    expect(result.current.files[1]?.items[0]?.status).toBe("confirmed_sign");

    // Undo on "b" reverts its conversion snapshot only.
    act(() => {
      result.current.handleSwitchFile("b");
    });
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files[1]?.items[0]?.status).toBe("suspected");
    expect(result.current.files[1]?.items[0]?.manualDecision).toBe("none");
    expect(result.current.files[0]?.items[0]?.status).toBe("suspected");
    // "a" was not converted, so its next undo step is the shared upload batch.
    act(() => {
      result.current.handleSwitchFile("a");
    });
    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.files).toEqual([]);
  });

  it("does not record history when no file has suspected items", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([createFile("a", [createItem("a-1")])]);
      result.current.confirmExportConversion();
    });

    expect(result.current.canUndo).toBe(true);
    act(() => {
      result.current.handleUndo();
    });
    // The only undo step was the upload batch itself.
    expect(result.current.files).toEqual([]);
  });
});

describe("useFileStore - status changes as single history steps", () => {
  it("records one snapshot for a multi-item change", () => {
    const { result } = setup();

    act(() => {
      result.current.uploadBatchComplete([
        createFile("a", [createItem("i-1"), createItem("i-2"), createItem("i-3")]),
      ]);
      result.current.commitFileChange("a", (current) => ({
        ...current,
        items: current.items.map((item) => ({
          ...item,
          status: "confirmed_sign" as SubtitleStatus,
          manualDecision: "confirmed_sign" as ManualDecision,
        })),
      }));
    });

    expect(result.current.activeFile?.items.map((item) => item.status)).toEqual([
      "confirmed_sign",
      "confirmed_sign",
      "confirmed_sign",
    ]);

    act(() => {
      result.current.handleUndo();
    });
    expect(result.current.activeFile?.items.map((item) => item.status)).toEqual([
      "normal",
      "normal",
      "normal",
    ]);
    expect(result.current.canUndo).toBe(true);
  });
});
