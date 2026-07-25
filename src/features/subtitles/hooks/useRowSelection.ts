import React, { useCallback, useEffect, useState } from "react";

import { SubtitleFile, SubtitleItem } from "../../../types";

export interface UseRowSelectionReturn {
  selectedItemId: string | null;
  selectedItemIds: string[];
  anchorItemId: string | null;
  isMouseSelecting: boolean;
  setSelectedItemId: React.Dispatch<React.SetStateAction<string | null>>;
  setSelectedItemIds: React.Dispatch<React.SetStateAction<string[]>>;
  setIsMouseSelecting: React.Dispatch<React.SetStateAction<boolean>>;
  resetSelection: () => void;
  handleRowMouseDown: (item: SubtitleItem, e: React.MouseEvent) => void;
  handleRowMouseEnter: (item: SubtitleItem) => void;
}

export function useRowSelection(activeFile: SubtitleFile | null): UseRowSelectionReturn {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [anchorItemId, setAnchorItemId] = useState<string | null>(null);
  const [isMouseSelecting, setIsMouseSelecting] = useState(false);

  useEffect(() => {
    const handleGlobalMouseUp = (): void => {
      setIsMouseSelecting(false);
    };
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, []);

  const resetSelection = useCallback(() => {
    setSelectedItemId(null);
    setSelectedItemIds([]);
    setAnchorItemId(null);
  }, []);

  const handleRowMouseDown = useCallback(
    (item: SubtitleItem, e: React.MouseEvent): void => {
      if (!activeFile) return;
      if (e.button !== 0) return;

      const itemsList = activeFile.items;

      if (e.shiftKey && anchorItemId) {
        const anchorIdx = itemsList.findIndex((i) => i.id === anchorItemId);
        const clickedIdx = itemsList.findIndex((i) => i.id === item.id);
        if (anchorIdx !== -1 && clickedIdx !== -1) {
          const start = Math.min(anchorIdx, clickedIdx);
          const end = Math.max(anchorIdx, clickedIdx);
          const newSelected = itemsList.slice(start, end + 1).map((i) => i.id);
          setSelectedItemIds(newSelected);
          setSelectedItemId(item.id);
        }
      } else if (e.ctrlKey || e.metaKey) {
        if (selectedItemIds.includes(item.id)) {
          const newSelected = selectedItemIds.filter((id) => id !== item.id);
          setSelectedItemIds(newSelected);
          if (selectedItemId === item.id) {
            setSelectedItemId(newSelected.length > 0 ? newSelected[newSelected.length - 1] : null);
          }
        } else {
          const newSelected = [...selectedItemIds, item.id];
          setSelectedItemIds(newSelected);
          setSelectedItemId(item.id);
        }
        setAnchorItemId(item.id);
      } else {
        setIsMouseSelecting(true);
        setSelectedItemId(item.id);
        setSelectedItemIds([item.id]);
        setAnchorItemId(item.id);
      }
    },
    [activeFile, anchorItemId, selectedItemId, selectedItemIds]
  );

  const handleRowMouseEnter = useCallback(
    (item: SubtitleItem): void => {
      if (!isMouseSelecting || !anchorItemId || !activeFile) return;

      const itemsList = activeFile.items;
      const anchorIdx = itemsList.findIndex((i) => i.id === anchorItemId);
      const enteredIdx = itemsList.findIndex((i) => i.id === item.id);

      if (anchorIdx !== -1 && enteredIdx !== -1) {
        const start = Math.min(anchorIdx, enteredIdx);
        const end = Math.max(anchorIdx, enteredIdx);
        const newSelected = itemsList.slice(start, end + 1).map((i) => i.id);
        setSelectedItemIds(newSelected);
        setSelectedItemId(item.id);
      }
    },
    [activeFile, anchorItemId, isMouseSelecting]
  );

  return {
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    isMouseSelecting,
    setSelectedItemId,
    setSelectedItemIds,
    setIsMouseSelecting,
    resetSelection,
    handleRowMouseDown,
    handleRowMouseEnter,
  };
}
