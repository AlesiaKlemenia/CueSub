import { SubtitleFile, SubtitleItem } from "@types";
import { Dispatch, MouseEvent, SetStateAction, useCallback, useEffect, useState } from "react";

import { getRangeIds } from "../utils/rangeSelection";

export interface UseRowSelectionStateReturn {
  selectedItemId: string | null;
  selectedItemIds: string[];
  anchorItemId: string | null;
  isMouseSelecting: boolean;
  setSelectedItemId: Dispatch<SetStateAction<string | null>>;
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>;
  setAnchorItemId: Dispatch<SetStateAction<string | null>>;
  setIsMouseSelecting: Dispatch<SetStateAction<boolean>>;
  resetSelection: () => void;
}

export interface UseRowSelectionControlsReturn {
  handleRowMouseDown: (
    item: SubtitleItem,
    e: MouseEvent,
    visibleItemsList?: SubtitleItem[]
  ) => void;
  handleRowMouseEnter: (item: SubtitleItem, visibleItemsList?: SubtitleItem[]) => void;
}

export interface UseRowSelectionReturn
  extends UseRowSelectionStateReturn, UseRowSelectionControlsReturn {}

export function useRowSelectionState(): UseRowSelectionStateReturn {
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

  return {
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    isMouseSelecting,
    setSelectedItemId,
    setSelectedItemIds,
    setAnchorItemId,
    setIsMouseSelecting,
    resetSelection,
  };
}

export function useRowSelectionControls(
  activeFile: SubtitleFile | null,
  state: UseRowSelectionStateReturn
): UseRowSelectionControlsReturn {
  const {
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    isMouseSelecting,
    setSelectedItemId,
    setSelectedItemIds,
    setAnchorItemId,
    setIsMouseSelecting,
  } = state;

  const handleRowMouseDown = useCallback(
    (item: SubtitleItem, e: MouseEvent, visibleItemsList?: SubtitleItem[]): void => {
      if (!activeFile) return;
      if (e.button !== 0) return;

      const itemsList = visibleItemsList || activeFile.items;

      if (e.shiftKey && anchorItemId) {
        const newSelected = getRangeIds(itemsList, anchorItemId, item.id);
        if (newSelected.length > 0) {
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
    [
      activeFile,
      anchorItemId,
      selectedItemId,
      selectedItemIds,
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId,
      setIsMouseSelecting,
    ]
  );

  const handleRowMouseEnter = useCallback(
    (item: SubtitleItem, visibleItemsList?: SubtitleItem[]): void => {
      if (!isMouseSelecting || !anchorItemId || !activeFile) return;

      const itemsList = visibleItemsList || activeFile.items;
      const newSelected = getRangeIds(itemsList, anchorItemId, item.id);

      if (newSelected.length > 0) {
        setSelectedItemIds(newSelected);
        setSelectedItemId(item.id);
      }
    },
    [activeFile, anchorItemId, isMouseSelecting, setSelectedItemId, setSelectedItemIds]
  );

  return {
    handleRowMouseDown,
    handleRowMouseEnter,
  };
}

export function useRowSelection(activeFile: SubtitleFile | null): UseRowSelectionReturn {
  const state = useRowSelectionState();
  const controls = useRowSelectionControls(activeFile, state);

  return {
    ...state,
    ...controls,
  };
}
