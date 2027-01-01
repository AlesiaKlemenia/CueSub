import { type SubtitleFile, type SubtitleItem } from "@types";
import { getExtension } from "@utils/fileExtension";
import { useMemo } from "react";

export interface UseSubtitleDerivedStateReturn {
  activeItem: SubtitleItem | null;
  isAssFile: boolean;
}

export function useSubtitleDerivedState(
  activeFile: SubtitleFile | null,
  selectedItemId: string | null
): UseSubtitleDerivedStateReturn {
  const activeItem = useMemo(
    () => activeFile?.items.find((i) => i.id === selectedItemId) || null,
    [activeFile, selectedItemId]
  );

  const isAssFile = useMemo(
    () => (activeFile ? getExtension(activeFile.name) === ".ass" : false),
    [activeFile]
  );

  return {
    activeItem,
    isAssFile,
  };
}
