import { type SubtitleFile, type ValidationRulesConfig } from "@types";
import { stripTags } from "@utils/validation";
import { type Dispatch, type SetStateAction, useCallback, useState } from "react";

import { serializeToASS } from "../utils/assSerializer";
import { clearTagsInItems } from "../utils/clearTags";
import { downloadBlob } from "../utils/downloadBlob";
import { generateExportFileName } from "../utils/exportUtils";

export type PendingExportAction = "vtt" | "combined";

export interface UseSubtitleExportReturn {
  warningOpen: boolean;
  pendingExportAction: PendingExportAction | null;
  handleClearTags: (targetIds: string[]) => void;
  handleExport: (options?: { convertSuspectedToConfirmed?: boolean }) => void;
  handleExportAss: () => void;
  handleExportCombined: () => void;
  handleConfirmExport: () => void;
  handleCancelExport: () => void;
}

export function useSubtitleExport(
  activeFile: SubtitleFile | null,
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>,
  validationConfig: ValidationRulesConfig
): UseSubtitleExportReturn {
  const [pendingExportAction, setPendingExportAction] = useState<PendingExportAction | null>(null);

  const handleClearTags = useCallback(
    (targetIds: string[]) => {
      if (!activeFile || targetIds.length === 0) return;

      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFile.id) return file;
          const updatedItems = clearTagsInItems(file.items, targetIds, validationConfig);
          return updatedItems === file.items ? file : { ...file, items: updatedItems };
        })
      );
    },
    [activeFile, setFiles, validationConfig]
  );

  /**
   * Pure export: builds and downloads VTT without mutating application state.
   *
   * Per spec §1.5 the VTT contains only `normal` and `ignored` rows; suspected and
   * confirmed signs are excluded. With `convertSuspected` suspected rows are treated as
   * confirmed signs, so they remain outside the VTT (they are exported to ASS instead).
   */
  const executeExport = useCallback(
    (fileToExport: SubtitleFile, convertSuspected: boolean = false): void => {
      const exportItems = fileToExport.items.filter((item) => {
        const effectiveStatus =
          convertSuspected && item.status === "suspected" ? "confirmed_sign" : item.status;
        return effectiveStatus === "normal" || effectiveStatus === "ignored";
      });

      // UTF-8 BOM for compatibility with some players/editors
      let vttText = "\uFEFF" + "WEBVTT\n\n";
      exportItems.forEach((item) => {
        const cleanContent = stripTags(item.content).replace(/\\N/gi, "\n").replace(/\n+$/, "");
        // Always use full HH:MM:SS.mmm format for maximum compatibility
        vttText += `${item.startTime} --> ${item.endTime}\n`;
        vttText += `${cleanContent}\n\n`;
      });

      const blob = new Blob([vttText], { type: "text/vtt;charset=utf-8;" });
      const downloadFileName = generateExportFileName(fileToExport.name, "_subs", "vtt");
      downloadBlob(blob, downloadFileName);
    },
    []
  );

  const exportAssFile = useCallback((fileToExport: SubtitleFile): void => {
    const signItems = fileToExport.items
      .filter((item) => item.status === "confirmed_sign" || item.status === "suspected")
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const assContent = serializeToASS(signItems, fileToExport.name);
    const blob = new Blob(["\uFEFF" + assContent], { type: "text/plain;charset=utf-8;" });
    downloadBlob(blob, generateExportFileName(fileToExport.name, "_signs", "ass"));
  }, []);

  const handleExport = useCallback(
    (options?: { convertSuspectedToConfirmed?: boolean }) => {
      if (!activeFile) return;

      const convertSuspected = options?.convertSuspectedToConfirmed ?? false;
      const hasSuspected = activeFile.items.some((item) => item.status === "suspected");

      if (hasSuspected && !convertSuspected) {
        setPendingExportAction("vtt");
        return;
      }

      executeExport(activeFile, convertSuspected);
    },
    [activeFile, executeExport]
  );

  const handleExportAss = useCallback(() => {
    if (!activeFile) return;
    exportAssFile(activeFile);
  }, [activeFile, exportAssFile]);

  const handleExportCombined = useCallback(() => {
    if (!activeFile) return;

    const hasSuspected = activeFile.items.some((item) => item.status === "suspected");
    if (hasSuspected) {
      setPendingExportAction("combined");
      return;
    }

    executeExport(activeFile, false);
    exportAssFile(activeFile);
  }, [activeFile, executeExport, exportAssFile]);

  const handleConfirmExport = useCallback(() => {
    if (!activeFile || !pendingExportAction) return;

    const updatedItems = activeFile.items.map((item) =>
      item.status === "suspected"
        ? { ...item, status: "confirmed_sign" as const, manualDecision: "confirmed_sign" as const }
        : item
    );
    const updatedFile: SubtitleFile = { ...activeFile, items: updatedItems };

    setFiles((prevFiles) =>
      prevFiles.map((file) => (file.id === activeFile.id ? updatedFile : file))
    );

    executeExport(updatedFile, false);
    if (pendingExportAction === "combined") {
      exportAssFile(updatedFile);
    }
    setPendingExportAction(null);
  }, [activeFile, pendingExportAction, setFiles, executeExport, exportAssFile]);

  const handleCancelExport = useCallback(() => {
    setPendingExportAction(null);
  }, []);

  return {
    warningOpen: pendingExportAction !== null,
    pendingExportAction,
    handleClearTags,
    handleExport,
    handleExportAss,
    handleExportCombined,
    handleConfirmExport,
    handleCancelExport,
  };
}
