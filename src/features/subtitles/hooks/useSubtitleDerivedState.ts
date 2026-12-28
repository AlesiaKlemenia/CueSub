import { type SubtitleFile, type SubtitleItem } from "@types";
import { getExtension } from "@utils/fileExtension";
import { useMemo } from "react";

export interface UseSubtitleDerivedStateReturn {
  activeItem: SubtitleItem | null;
  availableStyles: string[];
  availableActors: string[];
  availableEffects: string[];
  isAssFile: boolean;
}

const isNonEmptyString = (value: string): value is string => Boolean(value);

const collectUniqueValues = (values: string[]): string[] =>
  Array.from(new Set(values.filter(isNonEmptyString)));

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
    return collectUniqueValues(activeFile.items.map((i) => i.style));
  }, [activeFile]);

  const availableActors = useMemo(() => {
    if (!activeFile) return [];
    return collectUniqueValues(activeFile.items.map((i) => i.actor));
  }, [activeFile]);

  const availableEffects = useMemo(() => {
    if (!activeFile) return [];
    return collectUniqueValues(activeFile.items.map((i) => i.effect));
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
