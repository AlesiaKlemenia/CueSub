import { SubtitleFile, ValidationRulesConfig } from "@types";
import { calculateStatus, stripTags } from "@utils/validation";
import { Dispatch, SetStateAction, useCallback, useState } from "react";

import { serializeToASS } from "../utils/assSerializer";
import { downloadBlob } from "../utils/downloadBlob";
import { generateExportFileName } from "../utils/exportUtils";

export interface UseSubtitleExportReturn {
  warningOpen: boolean;
  setWarningOpen: Dispatch<SetStateAction<boolean>>;
  handleClearAllTags: () => void;
  handleExport: (options?: { convertSuspectedToConfirmed?: boolean }) => void;
  handleExportAss: () => void;
  handleExportCombined: () => void;
  handleConfirmExport: () => void;
  handleCancelExport: () => void;
}

export function useSubtitleExport(
  activeFile: SubtitleFile | null,
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>,
  validationConfig: ValidationRulesConfig,
  selectedItemIds: string[] = []
): UseSubtitleExportReturn {
  const [warningOpen, setWarningOpen] = useState(false);

  const handleClearAllTags = useCallback(() => {
    if (!activeFile) return;

    // Safety: if no items are selected, warn that all items will be affected
    const targetIds = new Set(selectedItemIds);
    const affectsAll = targetIds.size === 0;

    if (affectsAll && activeFile.items.length > 0) {
      // Still proceed, but this behavior is intentional — the UI should
      // indicate clearly that "Clear Tags" with no selection = clear all
      console.warn("handleClearAllTags: No selection — clearing tags from all items");
    }

    setFiles((prevFiles) =>
      prevFiles.map((file) => {
        if (file.id !== activeFile.id) return file;
        const updatedItems = file.items.map((item) => {
          if (targetIds.size > 0 && !targetIds.has(item.id)) return item;
          const cleaned = stripTags(item.content);
          if (cleaned === item.content) return item;
          const updated = { ...item, content: cleaned };
          const freshStatus = calculateStatus(updated, validationConfig);
          return { ...updated, status: freshStatus };
        });
        return { ...file, items: updatedItems };
      })
    );
  }, [activeFile, setFiles, validationConfig, selectedItemIds]);

  const executeExport = useCallback(
    (fileToExport: SubtitleFile, convertSuspected: boolean = false) => {
      let currentItems = fileToExport.items;

      if (convertSuspected) {
        currentItems = fileToExport.items.map((item) =>
          item.status === "suspected" ? { ...item, status: "confirmed_sign" as const } : item
        );
        setFiles((prevFiles) =>
          prevFiles.map((file) =>
            file.id === fileToExport.id ? { ...file, items: currentItems } : file
          )
        );
      }

      const exportItems = currentItems.filter((item) => item.status === "normal");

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
    [setFiles]
  );

  const handleExport = useCallback(
    (options?: { convertSuspectedToConfirmed?: boolean }) => {
      if (!activeFile) return;

      const convertSuspected = options?.convertSuspectedToConfirmed ?? false;
      const hasSuspected = activeFile.items.some((item) => item.status === "suspected");

      if (hasSuspected && !convertSuspected) {
        setWarningOpen(true);
        return;
      }

      executeExport(activeFile, convertSuspected);
    },
    [activeFile, executeExport]
  );

  const handleExportAss = useCallback(() => {
    if (!activeFile) return;

    const signItems = activeFile.items
      .filter((item) => item.status === "confirmed_sign" || item.status === "suspected")
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const assContent = serializeToASS(signItems, activeFile.name);
    const blob = new Blob(["\uFEFF" + assContent], { type: "text/plain;charset=utf-8;" });
    downloadBlob(blob, generateExportFileName(activeFile.name, "_signs", "ass"));
  }, [activeFile]);

  const handleExportCombined = useCallback(() => {
    if (!activeFile) return;
    executeExport(activeFile, false);
    setTimeout(() => {
      handleExportAss();
    }, 150);
  }, [activeFile, executeExport, handleExportAss]);

  const handleConfirmExport = useCallback(() => {
    if (!activeFile) return;
    executeExport(activeFile, true);
    setWarningOpen(false);
  }, [activeFile, executeExport]);

  const handleCancelExport = useCallback(() => {
    setWarningOpen(false);
  }, []);

  return {
    warningOpen,
    setWarningOpen,
    handleClearAllTags,
    handleExport,
    handleExportAss,
    handleExportCombined,
    handleConfirmExport,
    handleCancelExport,
  };
}
