import { SubtitleFile, SubtitleItem } from "@types";
import { getExtension } from "@utils/fileExtension";
import { useMemo } from "react";

export interface UseSubtitleDerivedStateReturn {
  activeItem: SubtitleItem | null;
  availableStyles: string[];
  availableActors: string[];
  availableEffects: string[];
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
    const styles = activeFile.items.map((i) => i.style).filter(Boolean) as string[];
    return Array.from(new Set(styles));
  }, [activeFile]);

  const availableActors = useMemo(() => {
    if (!activeFile) return [];
    const actors = activeFile.items.map((i) => i.actor).filter(Boolean) as string[];
    return Array.from(new Set(actors));
  }, [activeFile]);

  const availableEffects = useMemo(() => {
    if (!activeFile) return [];
    const effects = activeFile.items.map((i) => i.effect).filter(Boolean) as string[];
    return Array.from(new Set(effects));
  }, [activeFile]);

  const isAssFile = useMemo(
    () => (activeFile ? getExtension(activeFile.name) === ".ass" : false),
    [activeFile]
  );

  return {
    activeItem,
    availableStyles,
    availableActors,
    availableEffects,
    isAssFile,
  };
}
