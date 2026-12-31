import { act, renderHook } from "@testing-library/react";
import {
  type ManualDecision,
  type SubtitleFile,
  type SubtitleItem,
  type SubtitleStatus,
} from "@types";

import * as downloadBlobModule from "../utils/downloadBlob";
import { useSubtitleExport, type UseSubtitleExportReturn } from "./useSubtitleExport";

const readBlob = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (): void => resolve(String(reader.result));
    reader.onerror = (): void => reject(reader.error);
    reader.readAsText(blob);
  });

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

  const createFile = (items: SubtitleItem[], id = "f1"): SubtitleFile => ({
    id,
    name: "test.srt",
    items,
  });

  const setup = (
    items: SubtitleItem[]
  ): {
    result: { current: UseSubtitleExportReturn };
    confirmExportConversion: jest.Mock;
    getFiles: () => SubtitleFile[];
  } => {
    const files: SubtitleFile[] = [createFile(items)];
    const confirmExportConversion = jest.fn();
    const { result } = renderHook(() => useSubtitleExport(files[0]!, confirmExportConversion));

    return {
      result,
      confirmExportConversion,
      getFiles: () => files,
    };
  };

  let downloadBlobSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    downloadBlobSpy = jest.spyOn(downloadBlobModule, "downloadBlob").mockImplementation(() => {});
  });

  afterEach(() => {
    downloadBlobSpy.mockRestore();
  });

  describe("VTT export", () => {
    it("exports normal and ignored items and excludes suspected and confirmed signs", async () => {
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
      expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test_subs.vtt");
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
      const confirmExportConversion = jest.fn();
      const { result } = renderHook(() => useSubtitleExport(file, confirmExportConversion));

      act(() => {
        result.current.handleExport({ convertSuspectedToConfirmed: true });
      });

      expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test_subs.vtt");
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
      expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test_subs.vtt");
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
    it("exports ASS file with _signs postfix for confirmed_sign and suspected items", async () => {
      const { result, confirmExportConversion } = setup([
        normalItem,
        ignoredItem,
        suspectedItem,
        confirmedItem,
      ]);

      act(() => {
        result.current.handleExportAss();
      });

      expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test_signs.ass");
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
      expect(downloadBlobSpy).toHaveBeenNthCalledWith(1, expect.any(Blob), "test_subs.vtt");
      expect(downloadBlobSpy).toHaveBeenNthCalledWith(2, expect.any(Blob), "test_signs.ass");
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
      expect(downloadBlobSpy).toHaveBeenNthCalledWith(1, expect.any(Blob), "test_subs.vtt");
      expect(downloadBlobSpy).toHaveBeenNthCalledWith(2, expect.any(Blob), "test_signs.ass");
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
});
