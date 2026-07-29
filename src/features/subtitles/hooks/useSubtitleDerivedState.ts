import { SubtitleFile, SubtitleItem } from "@types";
import { useMemo } from "react";

export interface UseSubtitleDerivedStateReturn {
  activeItem: SubtitleItem | null;
  availableStyles: string[];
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

  const availableStyles = useMemo(() => {
    if (!activeFile) return [];
    const styles = activeFile.items.map((i) => i.style).filter(Boolean);
    return Array.from(new Set(styles));
  }, [activeFile]);

  const isAssFile = useMemo(
    () => activeFile?.name.toLowerCase().endsWith(".ass") || false,
    [activeFile]
  );

  return {
    activeItem,
    availableStyles,
    isAssFile,
  };
}
