import { act, renderHook } from "@testing-library/react";
import { type ManualDecision, type SubtitleFile, type SubtitleItem } from "@types";

import { useSubtitleItemsManager } from "./useSubtitleItemsManager";

describe("useSubtitleItemsManager", () => {
  const createMockItem = (
    id: string,
    content: string,
    status: SubtitleItem["status"] = "normal",
    index = 1,
    style = "Default",
    manualDecision: ManualDecision = "none"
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
    manualDecision,
  });

  const createMockFile = (items: SubtitleItem[]): SubtitleFile => ({
    id: "file-1",
    name: "test.srt",
    items,
  });

  const setup = (
    items: SubtitleItem[]
  ): {
    result: { current: ReturnType<typeof useSubtitleItemsManager> };
    commitFileChange: jest.Mock;
    updateFile: (updater: (file: SubtitleFile) => SubtitleFile) => void;
    getFiles: () => SubtitleFile[];
  } => {
    let files: SubtitleFile[] = [createMockFile(items)];
    const updateFile = (updater: (file: SubtitleFile) => SubtitleFile): void => {
      files = files.map((file) => (file.id === "file-1" ? updater(file) : file));
    };
    const commitFileChange = jest.fn(
      (fileId: string, updater: (file: SubtitleFile) => SubtitleFile) => {
        if (fileId === "file-1") updateFile(updater);
      }
    );

    const { result } = renderHook(() =>
      useSubtitleItemsManager({
        activeFileId: "file-1",
        commitFileChange,
      })
    );

    return {
      result,
      commitFileChange,
      updateFile,
      getFiles: () => files,
    };
  };

  describe("status transitions", () => {
    it("handleToggleStatus sets confirmed_sign and manualDecision on normal item", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "Hello"),
        createMockItem("2", "World"),
      ]);

      act(() => {
        result.current.handleToggleStatus("1", ["1"]);
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("confirmed_sign");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("confirmed_sign");
      expect(getFiles()[0]!.items[1]!.status).toBe("normal");
    });

    it("handleToggleStatus transitions confirmed_sign to ignored", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "Hello", "confirmed_sign", 1, "Signs"),
      ]);

      act(() => {
        result.current.handleToggleStatus("1", ["1"]);
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("ignored");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("ignored");
    });

    it("handleToggleStatus transitions ignored back to confirmed_sign", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "Hello", "ignored", 1, "Default", "ignored"),
      ]);

      act(() => {
        result.current.handleToggleStatus("1", ["1"]);
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("confirmed_sign");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("confirmed_sign");
    });

    it("handleConfirmRow updates suspected item to confirmed_sign", () => {
      const { result, getFiles } = setup([createMockItem("1", "Hello", "suspected")]);

      act(() => {
        result.current.handleConfirmRow("1", ["1"]);
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("confirmed_sign");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("confirmed_sign");
    });

    it("handleConfirmRow moves rule-based confirmed_sign to ignored (unmark)", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "Hello", "confirmed_sign", 1, "Signs"),
      ]);

      act(() => {
        result.current.handleConfirmRow("1", ["1"]);
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("ignored");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("ignored");
    });

    it("handleIgnoreRow updates confirmed_sign to ignored", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "Hello", "confirmed_sign", 1, "Default", "confirmed_sign"),
      ]);

      act(() => {
        result.current.handleIgnoreRow("1", ["1"]);
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("ignored");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("ignored");
    });
  });

  describe("handleSaveEditor", () => {
    it("updates only the item with the given id even when several rows are targeted", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "Hello"),
        createMockItem("2", "World", "normal", 2),
      ]);

      act(() => {
        result.current.handleSaveEditor("1", { content: "NEW SIGN TEXT" });
      });

      expect(getFiles()[0]!.items[0]!.content).toBe("NEW SIGN TEXT");
      expect(getFiles()[0]!.items[1]!.content).toBe("World");
    });

    it("resets manual decision and recalculates status when content changes", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "Hello", "ignored", 1, "Default", "ignored"),
      ]);

      act(() => {
        result.current.handleSaveEditor("1", { content: "UPPERCASE CONTENT" });
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("suspected");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("none");
    });

    it("resets manual decision when style changes to a sign style", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "hello world", "ignored", 1, "Default", "ignored"),
      ]);

      act(() => {
        result.current.handleSaveEditor("1", { style: "Signs" });
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("confirmed_sign");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("none");
    });

    it("keeps manual decision when only time fields change", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "hello world", "ignored", 1, "Default", "ignored"),
      ]);

      act(() => {
        result.current.handleSaveEditor("1", {
          startTime: "00:02:00.000",
          endTime: "00:02:05.000",
        });
      });

      expect(getFiles()[0]!.items[0]!.startTime).toBe("00:02:00.000");
      expect(getFiles()[0]!.items[0]!.endTime).toBe("00:02:05.000");
      expect(getFiles()[0]!.items[0]!.status).toBe("ignored");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("ignored");
    });

    it("does not revert status changed externally before the debounced save arrives", () => {
      const { result, updateFile, getFiles } = setup([createMockItem("1", "Hello")]);

      // External status change happened while the editor was still pending its patch
      updateFile((prev) => ({
        ...prev,
        items: [
          {
            ...prev.items[0]!,
            status: "confirmed_sign",
            manualDecision: "confirmed_sign",
          },
        ],
      }));

      act(() => {
        result.current.handleSaveEditor("1", { startTime: "00:09:00.000" });
      });

      expect(getFiles()[0]!.items[0]!.startTime).toBe("00:09:00.000");
      expect(getFiles()[0]!.items[0]!.status).toBe("confirmed_sign");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("confirmed_sign");
    });

    it("returns the same file reference when patch does not change anything", () => {
      const { result, getFiles } = setup([createMockItem("1", "Hello")]);
      const before = getFiles()[0];

      act(() => {
        result.current.handleSaveEditor("1", { content: "Hello", startTime: "00:01:00.000" });
      });

      expect(getFiles()[0]).toBe(before);
    });
  });

  describe("handleClearTags", () => {
    it("clears tags only on targeted items and resets their manual decision", () => {
      const items = [
        createMockItem("1", "<i>Tag 1</i>", "ignored", 1, "Default", "ignored"),
        createMockItem("2", "<b>Tag 2</b>", "ignored", 2, "Default", "ignored"),
      ];
      const { result, getFiles } = setup(items);

      act(() => {
        result.current.handleClearTags(["1"]);
      });

      expect(getFiles()[0]!.items[0]!.content).toBe("Tag 1");
      expect(getFiles()[0]!.items[0]!.status).toBe("normal");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("none");
      expect(getFiles()[0]!.items[1]!.content).toBe("<b>Tag 2</b>");
      expect(getFiles()[0]!.items[1]!.status).toBe("ignored");
      expect(getFiles()[0]!.items[1]!.manualDecision).toBe("ignored");
    });

    it("does nothing for an empty target list", () => {
      const { result, commitFileChange } = setup([createMockItem("1", "<i>Tag 1</i>")]);

      act(() => {
        result.current.handleClearTags([]);
      });

      expect(commitFileChange).not.toHaveBeenCalled();
    });

    it("keeps manual decision when targeted item has no tags to strip", () => {
      const { result, getFiles } = setup([
        createMockItem("1", "No tags", "ignored", 1, "Default", "ignored"),
      ]);

      act(() => {
        result.current.handleClearTags(["1"]);
      });

      expect(getFiles()[0]!.items[0]!.status).toBe("ignored");
      expect(getFiles()[0]!.items[0]!.manualDecision).toBe("ignored");
    });
  });

  describe("Shift-toggle range uses visible rows", () => {
    it("toggles only visible rows in visible order and does not touch filtered-out rows", () => {
      const items = [
        createMockItem("A", "Alpha"),
        createMockItem("B", "Beta"),
        createMockItem("C", "Gamma"),
      ];
      const { result, getFiles } = setup(items);

      // Visible list after search/filter: [C, A], hidden row B is not part of it.
      const visibleItems = [items[2]!, items[0]!];

      act(() => {
        result.current.handleToggleStatus("C", ["C"]);
      });
      act(() => {
        result.current.handleToggleStatus("A", ["C"], true, visibleItems);
      });

      expect(getFiles()[0]!.items.map((item) => item.id)).toEqual(["A", "B", "C"]);
      expect(getFiles()[0]!.items.map((item) => item.status)).toEqual([
        "confirmed_sign",
        "normal",
        "ignored",
      ]);
    });

    it("respects sorted visible order instead of file order", () => {
      const items = [
        createMockItem("A", "Alpha"),
        createMockItem("B", "Beta"),
        createMockItem("C", "Gamma"),
      ];
      const { result, getFiles } = setup(items);

      // Sorted descending: [C, B, A]. Toggle A, then Shift-toggle C → all visible rows.
      const visibleItems = [items[2]!, items[1]!, items[0]!];

      act(() => {
        result.current.handleToggleStatus("A", ["A"], false, visibleItems);
      });
      act(() => {
        result.current.handleToggleStatus("C", ["A"], true, visibleItems);
      });

      expect(getFiles()[0]!.items.map((item) => item.status)).toEqual([
        "ignored",
        "confirmed_sign",
        "confirmed_sign",
      ]);
    });

    it("falls back to the target row when the previous toggle anchor is filtered out", () => {
      const items = [
        createMockItem("A", "Alpha"),
        createMockItem("B", "Beta"),
        createMockItem("C", "Gamma"),
      ];
      const { result, getFiles } = setup(items);

      // First toggle C, then filter it out so only [A, B] are visible.
      const visibleItems = [items[0]!, items[1]!];

      act(() => {
        result.current.handleToggleStatus("C", ["C"]);
      });
      act(() => {
        result.current.handleToggleStatus("B", ["C"], true, visibleItems);
      });

      expect(getFiles()[0]!.items.map((item) => item.status)).toEqual([
        "normal",
        "confirmed_sign",
        "confirmed_sign",
      ]);
    });
  });
});
