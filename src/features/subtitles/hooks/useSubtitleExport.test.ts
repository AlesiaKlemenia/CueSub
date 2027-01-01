import { act, renderHook } from "@testing-library/react";
import {
  type ManualDecision,
  type SubtitleFile,
  type SubtitleItem,
  type SubtitleStatus,
} from "@types";
import { strFromU8, unzipSync } from "fflate";

import * as downloadBlobModule from "../utils/downloadBlob";
import { useSubtitleExport, type UseSubtitleExportReturn } from "./useSubtitleExport";

const readBlob = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (): void => resolve(String(reader.result));
    reader.onerror = (): void => reject(reader.error);
    reader.readAsText(blob);
  });

const readBlobBytes = (blob: Blob): Promise<Uint8Array> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (): void => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = (): void => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });

const ZIP_NAME_PATTERN = /^cuesub_(vtt|captions|combined)_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}\.zip$/;

describe("useSubtitleExport", () => {
  const createItem = (
    id: string,
    content: string,
    status: SubtitleStatus,
    manualDecision: ManualDecision = "none"
  ): SubtitleItem => ({
    id,
    index: Number(id),
    startTime: `00:00:0${id}.000`,
    endTime: `00:00:0${id}.500`,
    content,
    style: "Default",
    actor: "",
    effect: "",
    status,
    manualDecision,
  });

  const normalItem = createItem("1", "Normal line", "normal");
  const ignoredItem = createItem("2", "Ignored line", "ignored", "ignored");
  const suspectedItem = createItem("3", "SUSPECTED LINE", "suspected");
  const confirmedItem = createItem("4", "SIGN LINE", "confirmed_sign", "confirmed_sign");

  const createFile = (items: SubtitleItem[], id = "f1", name = "test.srt"): SubtitleFile => ({
    id,
    name,
    items,
  });

  const renderExportHook = (
    files: SubtitleFile[],
    activeFile: SubtitleFile | null = files[0] ?? null
  ): {
    result: { current: UseSubtitleExportReturn };
    confirmExportConversion: jest.Mock;
  } => {
    const confirmExportConversion = jest.fn();
    const { result } = renderHook(() =>
      useSubtitleExport(files, activeFile, confirmExportConversion)
    );
    return { result, confirmExportConversion };
  };

  const setup = (
    items: SubtitleItem[]
  ): {
    result: { current: UseSubtitleExportReturn };
    confirmExportConversion: jest.Mock;
  } => renderExportHook([createFile(items)]);

  let downloadBlobSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    downloadBlobSpy = jest.spyOn(downloadBlobModule, "downloadBlob").mockImplementation(() => {});
  });

  afterEach(() => {
    downloadBlobSpy.mockRestore();
  });

  describe("VTT export", () => {
    it("exports normal and ignored items with base .vtt name and excludes suspected and confirmed signs", async () => {
      const { result, confirmExportConversion } = setup([
        normalItem,
        ignoredItem,
        suspectedItem,
        confirmedItem,
      ]);

      act(() => {
        result.current.handleExport({ convertSuspectedToConfirmed: true });
      });

      expect(downloadBlobSpy).toHaveBeenCalledTimes(1);
      expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test.vtt");
      const vtt = await readBlob(downloadBlobSpy.mock.calls[0][0] as Blob);
      expect(vtt).toContain("Normal line");
      expect(vtt).toContain("Ignored line");
      expect(vtt).not.toContain("SUSPECTED LINE");
      expect(vtt).not.toContain("SIGN LINE");
      // Export is pure: it must not mutate application state
      expect(confirmExportConversion).not.toHaveBeenCalled();
    });

    it("does not mutate files when exporting with convertSuspectedToConfirmed", () => {
      const file = createFile([normalItem, suspectedItem]);
      const { result, confirmExportConversion } = renderExportHook([file]);

      act(() => {
        result.current.handleExport({ convertSuspectedToConfirmed: true });
      });

      expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test.vtt");
      expect(confirmExportConversion).not.toHaveBeenCalled();
      expect(file.items[1]!.status).toBe("suspected");
    });
  });

  describe("suspected rows confirmation", () => {
    it("opens warning modal when exporting file with suspected items and downloads nothing yet", () => {
      const { result, confirmExportConversion } = setup([normalItem, suspectedItem]);

      act(() => {
        result.current.handleExport();
      });

      expect(result.current.warningOpen).toBe(true);
      expect(result.current.pendingExportAction).toBe("vtt");
      expect(downloadBlobSpy).not.toHaveBeenCalled();
      expect(confirmExportConversion).not.toHaveBeenCalled();
    });

    it("delegates suspected conversion to confirmExportConversion on handleConfirmExport and closes modal", () => {
      const { result, confirmExportConversion } = setup([normalItem, suspectedItem]);

      act(() => {
        result.current.handleExport();
      });
      expect(result.current.warningOpen).toBe(true);

      act(() => {
        result.current.handleConfirmExport();
      });

      expect(confirmExportConversion).toHaveBeenCalledTimes(1);
      expect(confirmExportConversion).toHaveBeenCalledWith(["f1"]);
      expect(result.current.warningOpen).toBe(false);
      expect(result.current.pendingExportAction).toBeNull();
      expect(downloadBlobSpy).toHaveBeenCalledTimes(1);
      expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test.vtt");
    });

    it("exports confirmed rows without suspected items in VTT after confirmation", async () => {
      const { result } = setup([normalItem, suspectedItem]);

      act(() => {
        result.current.handleExport();
      });
      act(() => {
        result.current.handleConfirmExport();
      });

      const vtt = await readBlob(downloadBlobSpy.mock.calls[0][0] as Blob);
      expect(vtt).toContain("Normal line");
      expect(vtt).not.toContain("SUSPECTED LINE");
    });

    it("closes warning modal on handleCancelExport without modifying items", () => {
      const { result, confirmExportConversion } = setup([normalItem, suspectedItem]);

      act(() => {
        result.current.handleExport();
      });
      expect(result.current.warningOpen).toBe(true);

      act(() => {
        result.current.handleCancelExport();
      });

      expect(result.current.warningOpen).toBe(false);
      expect(result.current.pendingExportAction).toBeNull();
      expect(confirmExportConversion).not.toHaveBeenCalled();
      expect(downloadBlobSpy).not.toHaveBeenCalled();
    });
  });

  describe("ASS export", () => {
    it("exports ASS file with _captions.ass name for confirmed_sign and suspected items", async () => {
      const { result, confirmExportConversion } = setup([
        normalItem,
        ignoredItem,
        suspectedItem,
        confirmedItem,
      ]);

      act(() => {
        result.current.handleExportAss();
      });

      expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test_captions.ass");
      expect(confirmExportConversion).not.toHaveBeenCalled();
      const ass = await readBlob(downloadBlobSpy.mock.calls[0][0] as Blob);
      expect(ass).toContain("SUSPECTED LINE");
      expect(ass).toContain("SIGN LINE");
      expect(ass).not.toContain("Normal line");
      expect(ass).not.toContain("Ignored line");
    });
  });

  describe("combined export", () => {
    it("downloads both VTT and ASS immediately for a file without suspected items", async () => {
      const { result, confirmExportConversion } = setup([normalItem, confirmedItem]);

      act(() => {
        result.current.handleExportCombined();
      });

      expect(result.current.warningOpen).toBe(false);
      expect(downloadBlobSpy).toHaveBeenCalledTimes(2);
      expect(downloadBlobSpy).toHaveBeenNthCalledWith(1, expect.any(Blob), "test.vtt");
      expect(downloadBlobSpy).toHaveBeenNthCalledWith(2, expect.any(Blob), "test_captions.ass");
      expect(confirmExportConversion).not.toHaveBeenCalled();

      const vtt = await readBlob(downloadBlobSpy.mock.calls[0][0] as Blob);
      const ass = await readBlob(downloadBlobSpy.mock.calls[1][0] as Blob);
      expect(vtt).toContain("Normal line");
      expect(vtt).not.toContain("SIGN LINE");
      expect(ass).toContain("SIGN LINE");
    });

    it("does not download ASS before confirmation when file has suspected items", () => {
      const { result, confirmExportConversion } = setup([normalItem, suspectedItem]);

      act(() => {
        result.current.handleExportCombined();
      });

      expect(result.current.warningOpen).toBe(true);
      expect(result.current.pendingExportAction).toBe("combined");
      expect(downloadBlobSpy).not.toHaveBeenCalled();
      expect(confirmExportConversion).not.toHaveBeenCalled();
    });

    it("downloads both VTT and ASS after confirmation of combined export", async () => {
      const { result, confirmExportConversion } = setup([normalItem, suspectedItem]);

      act(() => {
        result.current.handleExportCombined();
      });
      act(() => {
        result.current.handleConfirmExport();
      });

      expect(result.current.warningOpen).toBe(false);
      expect(downloadBlobSpy).toHaveBeenCalledTimes(2);
      expect(downloadBlobSpy).toHaveBeenNthCalledWith(1, expect.any(Blob), "test.vtt");
      expect(downloadBlobSpy).toHaveBeenNthCalledWith(2, expect.any(Blob), "test_captions.ass");
      expect(confirmExportConversion).toHaveBeenCalledTimes(1);
      expect(confirmExportConversion).toHaveBeenCalledWith(["f1"]);

      const vtt = await readBlob(downloadBlobSpy.mock.calls[0][0] as Blob);
      const ass = await readBlob(downloadBlobSpy.mock.calls[1][0] as Blob);
      expect(vtt).toContain("Normal line");
      expect(vtt).not.toContain("SUSPECTED LINE");
      expect(ass).toContain("SUSPECTED LINE");
    });

    it("does not export anything after cancelled combined export", () => {
      const { result, confirmExportConversion } = setup([normalItem, suspectedItem]);

      act(() => {
        result.current.handleExportCombined();
      });
      act(() => {
        result.current.handleCancelExport();
      });
      act(() => {
        result.current.handleConfirmExport();
      });

      expect(downloadBlobSpy).not.toHaveBeenCalled();
      expect(confirmExportConversion).not.toHaveBeenCalled();
    });
  });

  describe("batch ZIP export", () => {
    const makeFiles = (): SubtitleFile[] => [
      createFile([normalItem, confirmedItem], "f1", "episode.srt"),
      createFile([ignoredItem], "f2", "special.srt"),
      createFile([createItem("9", "EMPTY ONLY", "normal")], "f3", ""),
    ];

    it("opens and cancels the composition dialog without exporting", () => {
      const { result } = renderExportHook(makeFiles());

      act(() => {
        result.current.handleOpenExportAll();
      });
      expect(result.current.compositionOpen).toBe(true);

      act(() => {
        result.current.handleCancelComposition();
      });
      expect(result.current.compositionOpen).toBe(false);
      expect(downloadBlobSpy).not.toHaveBeenCalled();
    });

    it("downloads a VTT-only ZIP with all exportable VTT files and skips files without VTT rows", async () => {
      const files = [
        createFile([normalItem, confirmedItem], "f1", "episode.srt"),
        createFile([confirmedItem], "f2", "signs_only.srt"),
      ];
      const { result, confirmExportConversion } = renderExportHook(files);

      act(() => {
        result.current.handleSelectComposition("vtt");
      });

      expect(result.current.compositionOpen).toBe(false);
      expect(result.current.warningOpen).toBe(false);
      expect(confirmExportConversion).not.toHaveBeenCalled();
      expect(downloadBlobSpy).toHaveBeenCalledTimes(1);
      const [zipBlob, fileName] = downloadBlobSpy.mock.calls[0] as [Blob, string];
      expect(fileName).toMatch(ZIP_NAME_PATTERN);
      expect(fileName).toContain("cuesub_vtt_");

      const unzipped = unzipSync(await readBlobBytes(zipBlob));
      expect(Object.keys(unzipped)).toEqual(["episode.vtt"]);
      const vtt = strFromU8(unzipped["episode.vtt"]!);
      expect(vtt).toContain("Normal line");
      expect(vtt).not.toContain("SIGN LINE");
    });

    it("downloads a captions-only ZIP with _captions.ass entries and skips files without sign rows", async () => {
      const files = [
        createFile([normalItem, suspectedItem], "f1", "episode.srt"),
        createFile([normalItem], "f2", "plain.srt"),
      ];
      const { result, confirmExportConversion } = renderExportHook(files);

      act(() => {
        result.current.handleSelectComposition("captions");
      });

      // Suspected rows trigger the global warning first.
      expect(result.current.warningOpen).toBe(true);
      expect(result.current.pendingExportAction).toBe("all_captions");
      expect(downloadBlobSpy).not.toHaveBeenCalled();

      act(() => {
        result.current.handleConfirmExport();
      });

      expect(confirmExportConversion).toHaveBeenCalledWith(["f1", "f2"]);
      expect(result.current.warningOpen).toBe(false);
      const [zipBlob, fileName] = downloadBlobSpy.mock.calls[0] as [Blob, string];
      expect(fileName).toContain("cuesub_captions_");

      const unzipped = unzipSync(await readBlobBytes(zipBlob));
      expect(Object.keys(unzipped)).toEqual(["episode_captions.ass"]);
      const ass = strFromU8(unzipped["episode_captions.ass"]!);
      expect(ass).toContain("SUSPECTED LINE");
      expect(ass).not.toContain("Normal line");
    });

    it("downloads a combined ZIP immediately when there are no suspected rows", async () => {
      const { result, confirmExportConversion } = renderExportHook(makeFiles());

      act(() => {
        result.current.handleSelectComposition("combined");
      });

      expect(result.current.warningOpen).toBe(false);
      expect(confirmExportConversion).not.toHaveBeenCalled();
      expect(downloadBlobSpy).toHaveBeenCalledTimes(1);
      const [zipBlob, fileName] = downloadBlobSpy.mock.calls[0] as [Blob, string];
      expect(fileName).toContain("cuesub_combined_");

      const unzipped = unzipSync(await readBlobBytes(zipBlob));
      expect(Object.keys(unzipped).sort()).toEqual([
        "episode.vtt",
        "episode_captions.ass",
        "special.vtt",
        "untitled.vtt",
      ]);
      expect(strFromU8(unzipped["episode_captions.ass"]!)).toContain("SIGN LINE");
      expect(strFromU8(unzipped["special.vtt"]!)).toContain("Ignored line");
    });

    it("does not download a ZIP when there is nothing to export and shows the info modal", () => {
      const files = [
        createFile([normalItem], "f1", "plain.srt"),
        createFile([ignoredItem], "f2", "other.srt"),
      ];
      const { result, confirmExportConversion } = renderExportHook(files);

      act(() => {
        result.current.handleSelectComposition("captions");
      });

      expect(result.current.nothingToExportOpen).toBe(true);
      expect(result.current.compositionOpen).toBe(false);
      expect(result.current.warningOpen).toBe(false);
      expect(confirmExportConversion).not.toHaveBeenCalled();
      expect(downloadBlobSpy).not.toHaveBeenCalled();

      act(() => {
        result.current.handleCloseNothingToExport();
      });
      expect(result.current.nothingToExportOpen).toBe(false);
    });

    it("shows one global warning for suspected rows across files and converts all files on confirm", async () => {
      const files = [
        createFile([normalItem, suspectedItem], "f1", "first.srt"),
        createFile(
          [
            createItem("5", "SUSPECTED A", "suspected"),
            createItem("6", "SUSPECTED B", "suspected"),
          ],
          "f2",
          "second.srt"
        ),
        createFile([normalItem], "f3", "clean.srt"),
      ];
      const { result, confirmExportConversion } = renderExportHook(files);

      act(() => {
        result.current.handleSelectComposition("combined");
      });

      expect(result.current.warningOpen).toBe(true);
      expect(result.current.pendingExportAction).toBe("all_combined");
      expect(result.current.suspectedSummary).toEqual({ filesCount: 2, linesCount: 3 });
      expect(downloadBlobSpy).not.toHaveBeenCalled();
      expect(confirmExportConversion).not.toHaveBeenCalled();

      act(() => {
        result.current.handleConfirmExport();
      });

      expect(confirmExportConversion).toHaveBeenCalledTimes(1);
      expect(confirmExportConversion).toHaveBeenCalledWith(["f1", "f2", "f3"]);
      expect(result.current.warningOpen).toBe(false);
      expect(result.current.pendingExportAction).toBeNull();
      expect(downloadBlobSpy).toHaveBeenCalledTimes(1);

      const [zipBlob] = downloadBlobSpy.mock.calls[0] as [Blob, string];
      const unzipped = unzipSync(await readBlobBytes(zipBlob));
      expect(Object.keys(unzipped).sort()).toEqual([
        "clean.vtt",
        "first.vtt",
        "first_captions.ass",
        "second_captions.ass",
      ]);
    });

    it("does not export or convert anything after cancelling the global warning", () => {
      const files = [
        createFile([normalItem, suspectedItem], "f1", "first.srt"),
        createFile([normalItem], "f2", "second.srt"),
      ];
      const { result, confirmExportConversion } = renderExportHook(files);

      act(() => {
        result.current.handleSelectComposition("vtt");
      });
      expect(result.current.warningOpen).toBe(true);

      act(() => {
        result.current.handleCancelExport();
      });

      expect(result.current.warningOpen).toBe(false);
      expect(result.current.pendingExportAction).toBeNull();
      expect(confirmExportConversion).not.toHaveBeenCalled();
      expect(downloadBlobSpy).not.toHaveBeenCalled();
    });
  });
});
