import { SubtitleFile, SubtitleItem, SubtitleStatus, ValidationRulesConfig } from "@types";
import { calculateStatus } from "@utils/validation";
import { Dispatch, SetStateAction, useCallback, useEffect, useRef } from "react";

export interface UseSubtitleItemsManagerParams {
  activeFileId: string | null;
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  validationConfig: ValidationRulesConfig;
}

export interface UseSubtitleItemsManagerReturn {
  handleToggleStatus: (id: string, selectedItemIds: string[], isShift?: boolean) => void;
  handleConfirmRow: (id: string, selectedItemIds: string[]) => void;
  handleIgnoreRow: (id: string, selectedItemIds: string[]) => void;
  handleSaveEditor: (
    updatedItem: SubtitleItem,
    activeItem: SubtitleItem | null,
    selectedItemIds: string[]
  ) => void;
}

export function useSubtitleItemsManager({
  activeFileId,
  setFiles,
  validationConfig,
}: UseSubtitleItemsManagerParams): UseSubtitleItemsManagerReturn {
  const lastToggledIdRef = useRef<string | null>(null);

  useEffect(() => {
    lastToggledIdRef.current = null;
  }, [activeFileId]);

  const handleToggleStatus = useCallback(
    (id: string, selectedItemIds: string[], isShift?: boolean) => {
      if (!activeFileId) return;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;

          const currentIndex = file.items.findIndex((item) => item.id === id);
          const targetItem = file.items[currentIndex];
          if (!targetItem) return file;

          const isCurrentlyChecked = targetItem.status === "confirmed_sign";
          const targetStatus: SubtitleStatus = isCurrentlyChecked ? "normal" : "confirmed_sign";

          const isTargetSelected = selectedItemIds.includes(id);

          if (isTargetSelected && selectedItemIds.length > 1) {
            const updatedItems = file.items.map((item) => {
              if (selectedItemIds.includes(item.id)) {
                return { ...item, status: targetStatus };
              }
              return item;
            });
            return { ...file, items: updatedItems };
          }

          const lastIndex = lastToggledIdRef.current
            ? file.items.findIndex((item) => item.id === lastToggledIdRef.current)
            : -1;

          if (isShift && lastIndex !== -1 && currentIndex !== lastIndex) {
            const start = Math.min(currentIndex, lastIndex);
            const end = Math.max(currentIndex, lastIndex);

            const updatedItems = file.items.map((item, idx) => {
              if (idx >= start && idx <= end) {
                return { ...item, status: targetStatus };
              }
              return item;
            });

            return { ...file, items: updatedItems };
          } else {
            const updatedItems = file.items.map((item) => {
              if (item.id !== id) return item;
              return { ...item, status: targetStatus };
            });

            return { ...file, items: updatedItems };
          }
        })
      );
      lastToggledIdRef.current = id;
    },
    [activeFileId, setFiles]
  );

  const handleConfirmRow = useCallback(
    (id: string, selectedItemIds: string[]) => {
      if (!activeFileId) return;
      const targets = selectedItemIds.includes(id) ? selectedItemIds : [id];
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          return {
            ...file,
            items: file.items.map((item) => {
              if (!targets.includes(item.id)) return item;
              if (item.status === "suspected") {
                return { ...item, status: "confirmed_sign" };
              }
              return item;
            }),
          };
        })
      );
    },
    [activeFileId, setFiles]
  );

  const handleIgnoreRow = useCallback(
    (id: string, selectedItemIds: string[]) => {
      if (!activeFileId) return;
      const targets = selectedItemIds.includes(id) ? selectedItemIds : [id];
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          return {
            ...file,
            items: file.items.map((item) => {
              if (!targets.includes(item.id)) return item;
              return { ...item, status: "normal" };
            }),
          };
        })
      );
    },
    [activeFileId, setFiles]
  );

  const handleSaveEditor = useCallback(
    (updatedItem: SubtitleItem, activeItem: SubtitleItem | null, selectedItemIds: string[]) => {
      if (!activeFileId || !activeItem) return;

      const changedField = (Object.keys(updatedItem) as Array<keyof SubtitleItem>).find(
        (key) => updatedItem[key] !== activeItem[key]
      );

      if (!changedField) return;
      const newValue = updatedItem[changedField];

      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          return {
            ...file,
            items: file.items.map((item) => {
              if (selectedItemIds.includes(item.id)) {
                const updated = { ...item, [changedField]: newValue };
                const freshStatus = calculateStatus(updated, validationConfig);
                return { ...updated, status: freshStatus };
              }
              return item;
            }),
          };
        })
      );
    },
    [activeFileId, setFiles, validationConfig]
  );

  return {
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
  };
}
