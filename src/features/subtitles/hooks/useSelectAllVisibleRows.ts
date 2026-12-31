import { type SubtitleItem } from "@types";
import { type Dispatch, type RefObject, type SetStateAction, useCallback } from "react";

export function useSelectAllVisibleRows(
  visibleItemsRef: RefObject<SubtitleItem[]>,
  activeId: string | null,
  setSelectedItemId: Dispatch<SetStateAction<string | null>>,
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>,
  setAnchorItemId: Dispatch<SetStateAction<string | null>>
): () => void {
  return useCallback((): void => {
    const ids = visibleItemsRef.current.map((item) => item.id);
    setSelectedItemIds(ids);
    setAnchorItemId(ids[0] ?? null);
    if (activeId === null || !ids.includes(activeId)) {
      setSelectedItemId(ids[0] ?? null);
    }
  }, [activeId, setAnchorItemId, setSelectedItemId, setSelectedItemIds, visibleItemsRef]);
}
