import { SubtitleFile, ValidationRulesConfig } from "@types";
import { calculateStatus, stripTags } from "@utils/validation";
import { Dispatch, SetStateAction, useCallback, useState } from "react";

export interface UseSubtitleExportReturn {
  warningOpen: boolean;
  setWarningOpen: Dispatch<SetStateAction<boolean>>;
  handleClearAllTags: () => void;
  handleExport: () => void;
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

  const handleExport = useCallback(() => {
    if (!activeFile) return;

    const hasSuspected = activeFile.items.some((item) => item.status === "suspected");
    if (hasSuspected) {
      setWarningOpen(true);
      return;
    }

    const exportItems = activeFile.items.filter((item) => item.status === "normal");

    // UTF-8 BOM for compatibility with some players/editors
    let vttText = "\uFEFF" + "WEBVTT\n\n";
    exportItems.forEach((item) => {
      const cleanContent = stripTags(item.content).replace(/\\N/gi, "\n").replace(/\n+$/, "");
      // Always use full HH:MM:SS.mmm format for maximum compatibility
      vttText += `${item.startTime} --> ${item.endTime}\n`;
      vttText += `${cleanContent}\n\n`;
    });

    const blob = new Blob([vttText], { type: "text/vtt;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement("a");
      link.href = url;

      const baseName = activeFile.name.substring(0, activeFile.name.lastIndexOf("."));
      link.setAttribute("download", `${baseName}_exported.vtt`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      URL.revokeObjectURL(url);
    }
  }, [activeFile]);

  return {
    warningOpen,
    setWarningOpen,
    handleClearAllTags,
    handleExport,
  };
}
