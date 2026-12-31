import { type SubtitleItem } from "@types";
import { type Dispatch, type SetStateAction, useEffect, useRef } from "react";

import { getRangeIds } from "../utils/rangeSelection";

export interface UseSubtitleHotkeysParams {
  itemsList: SubtitleItem[];
  selectedItemId: string | null;
  anchorItemId: string | null;
  handleExport: () => void;
  handleClearAllTags: () => void;
  handleToggleStatus: (id: string) => void;
  onSelectAll: () => void;
  onConfirmRow: (id: string) => void;
  setSelectedItemId: (id: string | null) => void;
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>;
  setAnchorItemId: Dispatch<SetStateAction<string | null>>;
}

const isEditableTarget = (target: Element | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName;
  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    target.isContentEditable ||
    target.getAttribute("contenteditable") === "true"
  );
};

export function useSubtitleHotkeys(params: UseSubtitleHotkeysParams): void {
  const latestRef = useRef(params);

  useEffect(() => {
    latestRef.current = params;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (isEditableTarget(document.activeElement)) return;

      // Ignore global hotkeys when any modal dialog is currently open
      if (document.querySelector('[role="dialog"]')) return;

      const current = latestRef.current;

      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === "KeyA") {
        e.preventDefault();
        current.onSelectAll();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.code === "KeyE") {
        e.preventDefault();
        current.handleExport();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.altKey && e.code === "KeyT") {
        e.preventDefault();
        current.handleClearAllTags();
        return;
      }

      const { itemsList, selectedItemId, anchorItemId } = current;
      if (!itemsList || itemsList.length === 0) return;

      if (e.key === "Enter") {
        if (!selectedItemId) return;
        const selectedItem = itemsList.find((item) => item.id === selectedItemId);
        if (selectedItem?.status === "suspected") {
          e.preventDefault();
          current.onConfirmRow(selectedItemId);
        }
        return;
      }

      const currentIndex = itemsList.findIndex((item) => item.id === selectedItemId);

      const moveSelection = (targetIndex: number): void => {
        const targetItem = itemsList[targetIndex];
        if (!targetItem) return;

        if (e.shiftKey) {
          const fallbackAnchor = selectedItemId ?? targetItem.id;
          const anchorCandidate = anchorItemId ?? fallbackAnchor;
          const anchor = itemsList.some((item) => item.id === anchorCandidate)
            ? anchorCandidate
            : fallbackAnchor;
          const rangeIds = getRangeIds(itemsList, anchor, targetItem.id);

          current.setSelectedItemIds(rangeIds.length > 0 ? rangeIds : [targetItem.id]);
          current.setSelectedItemId(targetItem.id);
          current.setAnchorItemId(anchor);
        } else {
          current.setSelectedItemId(targetItem.id);
          current.setSelectedItemIds([targetItem.id]);
          current.setAnchorItemId(targetItem.id);
        }
      };

      if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : currentIndex === -1 ? 0 : -1;
        if (prevIndex !== -1) moveSelection(prevIndex);
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex =
          currentIndex < itemsList.length - 1 ? currentIndex + 1 : currentIndex === -1 ? 0 : -1;
        if (nextIndex !== -1) moveSelection(nextIndex);
        return;
      }

      if (e.key === " ") {
        e.preventDefault();
        if (selectedItemId) {
          current.handleToggleStatus(selectedItemId);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
