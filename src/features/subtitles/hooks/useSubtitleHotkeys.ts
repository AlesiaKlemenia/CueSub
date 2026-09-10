import { SubtitleItem } from "@types";
import { Dispatch, SetStateAction, useEffect } from "react";

export interface UseSubtitleHotkeysParams {
  itemsList: SubtitleItem[];
  selectedItemId: string | null;
  anchorItemId: string | null;
  handleExport: () => void;
  handleClearAllTags: () => void;
  handleToggleStatus: (id: string) => void;
  setSelectedItemId: (id: string | null) => void;
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>;
}

export function useSubtitleHotkeys({
  itemsList,
  selectedItemId,
  anchorItemId,
  handleExport,
  handleClearAllTags,
  handleToggleStatus,
  setSelectedItemId,
  setSelectedItemIds,
}: UseSubtitleHotkeysParams): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      // Ignore global hotkeys when any modal dialog is currently open
      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.code === "KeyE") {
        e.preventDefault();
        handleExport();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.altKey && e.code === "KeyT") {
        e.preventDefault();
        handleClearAllTags();
        return;
      }

      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.tagName === "SELECT"
      ) {
        return;
      }

      if (!itemsList || itemsList.length === 0) return;

      const currentIndex = itemsList.findIndex((item) => item.id === selectedItemId);

      if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : currentIndex === -1 ? 0 : -1;
        if (prevIndex !== -1) {
          const targetItem = itemsList[prevIndex];
          if (e.shiftKey) {
            const anchor = anchorItemId || selectedItemId || targetItem.id;
            const start = Math.min(
              itemsList.findIndex((i) => i.id === anchor),
              prevIndex
            );
            const end = Math.max(
              itemsList.findIndex((i) => i.id === anchor),
              prevIndex
            );
            const newSelected = itemsList.slice(start, end + 1).map((i) => i.id);
            setSelectedItemIds(newSelected);
            setSelectedItemId(targetItem.id);
          } else {
            setSelectedItemId(targetItem.id);
            setSelectedItemIds([targetItem.id]);
          }
        }
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex =
          currentIndex < itemsList.length - 1 ? currentIndex + 1 : currentIndex === -1 ? 0 : -1;
        if (nextIndex !== -1) {
          const targetItem = itemsList[nextIndex];
          if (e.shiftKey) {
            const anchor = anchorItemId || selectedItemId || targetItem.id;
            const start = Math.min(
              itemsList.findIndex((i) => i.id === anchor),
              nextIndex
            );
            const end = Math.max(
              itemsList.findIndex((i) => i.id === anchor),
              nextIndex
            );
            const newSelected = itemsList.slice(start, end + 1).map((i) => i.id);
            setSelectedItemIds(newSelected);
            setSelectedItemId(targetItem.id);
          } else {
            setSelectedItemId(targetItem.id);
            setSelectedItemIds([targetItem.id]);
          }
        }
      }

      if (e.key === " ") {
        e.preventDefault();
        if (selectedItemId) {
          handleToggleStatus(selectedItemId);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    itemsList,
    selectedItemId,
    anchorItemId,
    handleExport,
    handleClearAllTags,
    handleToggleStatus,
    setSelectedItemId,
    setSelectedItemIds,
  ]);
}
