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
    const targetIds = new Set(selectedItemIds);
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

    let vttText = "WEBVTT\n\n";
    exportItems.forEach((item) => {
      const cleanContent = stripTags(item.content).replace(/\\N/gi, "\n").replace(/\n+$/, "");
      const formatTime = (timeStr: string): string =>
        timeStr.startsWith("00:") ? timeStr.substring(3) : timeStr;
      vttText += `${formatTime(item.startTime)} --> ${formatTime(item.endTime)}\n`;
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
