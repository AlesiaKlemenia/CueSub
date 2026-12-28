import { SubtitleEditorPatch, SubtitleFile, SubtitleItem, ValidationRulesConfig } from "@types";
import { Dispatch, SetStateAction, useCallback, useEffect, useRef } from "react";

import { clearTagsInItems } from "../utils/clearTags";
import { getRangeIds } from "../utils/rangeSelection";
import { resolveStatus, transitionStatus } from "../utils/statusFsm";

export interface UseSubtitleItemsManagerParams {
  activeFileId: string | null;
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  validationConfig: ValidationRulesConfig;
}

export interface UseSubtitleItemsManagerReturn {
  handleToggleStatus: (
    id: string,
    selectedItemIds: string[],
    isShift?: boolean,
    visibleItems?: SubtitleItem[]
  ) => void;
  handleConfirmRow: (id: string, selectedItemIds: string[]) => void;
  handleIgnoreRow: (id: string, selectedItemIds: string[]) => void;
  handleSaveEditor: (sourceItemId: string, patch: SubtitleEditorPatch) => void;
  handleClearTags: (targetIds: string[]) => void;
}

/** Fields that affect validation rules; changing them resets a manual decision. */
const RULE_FIELDS: ReadonlySet<keyof SubtitleEditorPatch> = new Set<keyof SubtitleEditorPatch>([
  "style",
  "actor",
  "effect",
  "content",
]);

/** Type-safe patch field assignment avoiding `any` casts */
function assignPatchField<K extends keyof SubtitleEditorPatch>(
  target: SubtitleItem,
  patch: SubtitleEditorPatch,
  key: K
): void {
  const value = patch[key];
  if (value !== undefined) {
    target[key] = value;
  }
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
    (id: string, selectedItemIds: string[], isShift?: boolean, visibleItems?: SubtitleItem[]) => {
      if (!activeFileId) return;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;

          const targetItem = file.items.find((item) => item.id === id);
          if (!targetItem) return file;

          const isTargetSelected = selectedItemIds.includes(id);
          let targetIds: string[];

          if (isTargetSelected && selectedItemIds.length > 1) {
            targetIds = selectedItemIds;
          } else if (isShift && lastToggledIdRef.current) {
            const rangeSource = visibleItems ?? file.items;
            const rangeIds = getRangeIds(rangeSource, lastToggledIdRef.current, id);
            targetIds = rangeIds.length > 0 ? rangeIds : [id];
          } else {
            targetIds = [id];
          }

          const targetIdSet = new Set(targetIds);
          return {
            ...file,
            items: file.items.map((item) =>
              targetIdSet.has(item.id) ? { ...item, ...transitionStatus(item, "TOGGLE") } : item
            ),
          };
        })
      );
      lastToggledIdRef.current = id;
    },
    [activeFileId, setFiles]
  );

  const handleConfirmRow = useCallback(
    (id: string, selectedItemIds: string[]) => {
      if (!activeFileId) return;
      const targets = new Set(selectedItemIds.includes(id) ? selectedItemIds : [id]);
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          return {
            ...file,
            items: file.items.map((item) =>
              targets.has(item.id) ? { ...item, ...transitionStatus(item, "CONFIRM") } : item
            ),
          };
        })
      );
    },
    [activeFileId, setFiles]
  );

  const handleIgnoreRow = useCallback(
    (id: string, selectedItemIds: string[]) => {
      if (!activeFileId) return;
      const targets = new Set(selectedItemIds.includes(id) ? selectedItemIds : [id]);
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          return {
            ...file,
            items: file.items.map((item) =>
              targets.has(item.id) ? { ...item, ...transitionStatus(item, "IGNORE") } : item
            ),
          };
        })
      );
    },
    [activeFileId, setFiles]
  );

  const handleSaveEditor = useCallback(
    (sourceItemId: string, patch: SubtitleEditorPatch) => {
      if (!activeFileId) return;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;

          let changed = false;
          const updatedItems = file.items.map((item) => {
            if (item.id !== sourceItemId) return item;

            const changedFields = (Object.keys(patch) as Array<keyof SubtitleEditorPatch>).filter(
              (key) => patch[key] !== undefined && patch[key] !== item[key]
            );
            if (changedFields.length === 0) return item;

            const updated: SubtitleItem = { ...item };
            let touchesRuleField = false;
            for (const field of changedFields) {
              assignPatchField(updated, patch, field);
              if (RULE_FIELDS.has(field)) {
                touchesRuleField = true;
              }
            }

            if (touchesRuleField) {
              updated.manualDecision = "none";
              updated.status = resolveStatus(updated, validationConfig);
            }

            changed = true;
            return updated;
          });

          return changed ? { ...file, items: updatedItems } : file;
        })
      );
    },
    [activeFileId, setFiles, validationConfig]
  );

  const handleClearTags = useCallback(
    (targetIds: string[]) => {
      if (!activeFileId || targetIds.length === 0) return;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          const updatedItems = clearTagsInItems(file.items, targetIds, validationConfig);
          return updatedItems === file.items ? file : { ...file, items: updatedItems };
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
    handleClearTags,
  };
}
