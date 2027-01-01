import { type SubtitleFile } from "@types";
import { useCallback, useMemo, useState } from "react";

import { downloadBlob } from "../utils/downloadBlob";
import { buildExportZip, buildExportZipEntries, generateZipFileName } from "../utils/exportArchive";
import {
  buildSignsAssContent,
  buildVttContent,
  type ExportComposition,
  generateExportFileName,
  getExportableSignItems,
  getExportableVttItems,
} from "../utils/exportUtils";

export type PendingExportAction = "vtt" | "combined" | "all_vtt" | "all_captions" | "all_combined";

export interface SuspectedSummary {
  filesCount: number;
  linesCount: number;
}

export interface UseSubtitleExportReturn {
  warningOpen: boolean;
  pendingExportAction: PendingExportAction | null;
  suspectedSummary: SuspectedSummary;
  compositionOpen: boolean;
  nothingToExportOpen: boolean;
  handleExport: (options?: { convertSuspectedToConfirmed?: boolean }) => void;
  handleExportAss: () => void;
  handleExportCombined: () => void;
  handleOpenExportAll: () => void;
  handleSelectComposition: (composition: ExportComposition) => void;
  handleCancelComposition: () => void;
  handleConfirmExport: () => void;
  handleCancelExport: () => void;
  handleCloseNothingToExport: () => void;
}

const COMPOSITION_BY_ACTION: Partial<Record<PendingExportAction, ExportComposition>> = {
  all_vtt: "vtt",
  all_captions: "captions",
  all_combined: "combined",
};

function summarizeSuspected(files: SubtitleFile[]): SuspectedSummary {
  let filesCount = 0;
  let linesCount = 0;
  files.forEach((file) => {
    const suspectedCount = file.items.filter((item) => item.status === "suspected").length;
    if (suspectedCount > 0) {
      filesCount += 1;
      linesCount += suspectedCount;
    }
  });
  return { filesCount, linesCount };
}

function convertSuspectedInFiles(files: SubtitleFile[]): SubtitleFile[] {
  return files.map((file) => {
    if (!file.items.some((item) => item.status === "suspected")) return file;
    return {
      ...file,
      items: file.items.map((item) =>
        item.status === "suspected"
          ? {
              ...item,
              status: "confirmed_sign" as const,
              manualDecision: "confirmed_sign" as const,
            }
          : item
      ),
    };
  });
}

export function useSubtitleExport(
  files: SubtitleFile[],
  activeFile: SubtitleFile | null,
  confirmExportConversion: (fileIds: string[]) => void
): UseSubtitleExportReturn {
  const [pendingExportAction, setPendingExportAction] = useState<PendingExportAction | null>(null);
  const [compositionOpen, setCompositionOpen] = useState(false);
  const [nothingToExportOpen, setNothingToExportOpen] = useState(false);

  const suspectedSummary = useMemo(() => summarizeSuspected(files), [files]);

  /**
   * Pure export: builds and downloads VTT without mutating application state.
   * The VTT contains only `normal` and `ignored` rows; suspected and confirmed signs are
   * excluded (after export confirmation suspected rows become confirmed signs, so they
   * remain outside the VTT and are exported to ASS instead).
   */
  const executeVttExport = useCallback((fileToExport: SubtitleFile): void => {
    const vttContent = buildVttContent(getExportableVttItems(fileToExport.items));
    const blob = new Blob([vttContent], { type: "text/vtt;charset=utf-8;" });
    downloadBlob(blob, generateExportFileName(fileToExport.name, "", "vtt"));
  }, []);

  const executeAssExport = useCallback((fileToExport: SubtitleFile): void => {
    const assContent = buildSignsAssContent(
      fileToExport,
      getExportableSignItems(fileToExport.items)
    );
    const blob = new Blob([assContent], { type: "text/plain;charset=utf-8;" });
    downloadBlob(blob, generateExportFileName(fileToExport.name, "_captions", "ass"));
  }, []);

  const executeZipExport = useCallback(
    (filesToExport: SubtitleFile[], composition: ExportComposition): void => {
      const zipData = buildExportZip(filesToExport, composition);
      if (!zipData) {
        setNothingToExportOpen(true);
        return;
      }
      const blob = new Blob([zipData], { type: "application/zip" });
      downloadBlob(blob, generateZipFileName(composition));
    },
    []
  );

  const handleExport = useCallback(
    (options?: { convertSuspectedToConfirmed?: boolean }) => {
      if (!activeFile) return;

      const convertSuspected = options?.convertSuspectedToConfirmed ?? false;
      const hasSuspected = activeFile.items.some((item) => item.status === "suspected");

      if (hasSuspected && !convertSuspected) {
        setPendingExportAction("vtt");
        return;
      }

      executeVttExport(activeFile);
    },
    [activeFile, executeVttExport]
  );

  const handleExportAss = useCallback(() => {
    if (!activeFile) return;
    executeAssExport(activeFile);
  }, [activeFile, executeAssExport]);

  const handleExportCombined = useCallback(() => {
    if (!activeFile) return;

    const hasSuspected = activeFile.items.some((item) => item.status === "suspected");
    if (hasSuspected) {
      setPendingExportAction("combined");
      return;
    }

    executeVttExport(activeFile);
    executeAssExport(activeFile);
  }, [activeFile, executeVttExport, executeAssExport]);

  const handleOpenExportAll = useCallback(() => {
    setCompositionOpen(true);
  }, []);

  const handleCancelComposition = useCallback(() => {
    setCompositionOpen(false);
  }, []);

  const handleSelectComposition = useCallback(
    (composition: ExportComposition) => {
      setCompositionOpen(false);

      if (buildExportZipEntries(files, composition).length === 0) {
        setNothingToExportOpen(true);
        return;
      }

      if (suspectedSummary.filesCount > 0) {
        const actionByComposition: Record<ExportComposition, PendingExportAction> = {
          vtt: "all_vtt",
          captions: "all_captions",
          combined: "all_combined",
        };
        setPendingExportAction(actionByComposition[composition]);
        return;
      }

      executeZipExport(files, composition);
    },
    [files, suspectedSummary.filesCount, executeZipExport]
  );

  const handleConfirmExport = useCallback(() => {
    if (!pendingExportAction) return;

    const batchComposition = COMPOSITION_BY_ACTION[pendingExportAction];
    if (batchComposition) {
      const updatedFiles = convertSuspectedInFiles(files);
      confirmExportConversion(files.map((file) => file.id));
      executeZipExport(updatedFiles, batchComposition);
      setPendingExportAction(null);
      return;
    }

    if (!activeFile) return;

    const updatedItems = activeFile.items.map((item) =>
      item.status === "suspected"
        ? { ...item, status: "confirmed_sign" as const, manualDecision: "confirmed_sign" as const }
        : item
    );
    const updatedFile: SubtitleFile = { ...activeFile, items: updatedItems };

    confirmExportConversion([activeFile.id]);

    executeVttExport(updatedFile);
    if (pendingExportAction === "combined") {
      executeAssExport(updatedFile);
    }
    setPendingExportAction(null);
  }, [
    activeFile,
    pendingExportAction,
    files,
    confirmExportConversion,
    executeVttExport,
    executeAssExport,
    executeZipExport,
  ]);

  const handleCancelExport = useCallback(() => {
    setPendingExportAction(null);
  }, []);

  const handleCloseNothingToExport = useCallback(() => {
    setNothingToExportOpen(false);
  }, []);

  return {
    warningOpen: pendingExportAction !== null,
    pendingExportAction,
    suspectedSummary,
    compositionOpen,
    nothingToExportOpen,
    handleExport,
    handleExportAss,
    handleExportCombined,
    handleOpenExportAll,
    handleSelectComposition,
    handleCancelComposition,
    handleConfirmExport,
    handleCancelExport,
    handleCloseNothingToExport,
  };
}
