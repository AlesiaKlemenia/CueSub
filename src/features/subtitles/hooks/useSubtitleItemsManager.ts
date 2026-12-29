import {
  type SubtitleEditorPatch,
  type SubtitleFile,
  type SubtitleItem,
  type ValidationRulesConfig,
} from "@types";
import { type Dispatch, type SetStateAction, useCallback, useEffect, useRef } from "react";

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
  const activeFileIdRef = useRef(activeFileId);
  const validationConfigRef = useRef(validationConfig);

  useEffect(() => {
    activeFileIdRef.current = activeFileId;
  }, [activeFileId]);

  useEffect(() => {
    validationConfigRef.current = validationConfig;
  }, [validationConfig]);

  useEffect(() => {
    lastToggledIdRef.current = null;
  }, [activeFileId]);

  const handleToggleStatus = useCallback(
    (id: string, selectedItemIds: string[], isShift?: boolean, visibleItems?: SubtitleItem[]) => {
      const currentActiveFileId = activeFileIdRef.current;
      if (!currentActiveFileId) return;
      // Capture before the state updater runs: React may invoke it lazily, after the ref advances.
      const previousToggledId = lastToggledIdRef.current;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== currentActiveFileId) return file;

          const targetItem = file.items.find((item) => item.id === id);
          if (!targetItem) return file;

          const isTargetSelected = selectedItemIds.includes(id);
          let targetIds: string[];

          if (isTargetSelected && selectedItemIds.length > 1) {
            targetIds = selectedItemIds;
          } else if (isShift && previousToggledId) {
            const rangeSource = visibleItems ?? file.items;
            const rangeIds = getRangeIds(rangeSource, previousToggledId, id);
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
    [setFiles]
  );

  const handleConfirmRow = useCallback(
    (id: string, selectedItemIds: string[]) => {
      const currentActiveFileId = activeFileIdRef.current;
      if (!currentActiveFileId) return;
      const targets = new Set(selectedItemIds.includes(id) ? selectedItemIds : [id]);
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== currentActiveFileId) return file;
          return {
            ...file,
            items: file.items.map((item) =>
              targets.has(item.id) ? { ...item, ...transitionStatus(item, "CONFIRM") } : item
            ),
          };
        })
      );
    },
    [setFiles]
  );

  const handleIgnoreRow = useCallback(
    (id: string, selectedItemIds: string[]) => {
      const currentActiveFileId = activeFileIdRef.current;
      if (!currentActiveFileId) return;
      const targets = new Set(selectedItemIds.includes(id) ? selectedItemIds : [id]);
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== currentActiveFileId) return file;
          return {
            ...file,
            items: file.items.map((item) =>
              targets.has(item.id) ? { ...item, ...transitionStatus(item, "IGNORE") } : item
            ),
          };
        })
      );
    },
    [setFiles]
  );

  const handleSaveEditor = useCallback(
    (sourceItemId: string, patch: SubtitleEditorPatch) => {
      const currentActiveFileId = activeFileIdRef.current;
      if (!currentActiveFileId) return;
      const currentValidationConfig = validationConfigRef.current;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== currentActiveFileId) return file;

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
              updated.status = resolveStatus(updated, currentValidationConfig);
            }

            changed = true;
            return updated;
          });

          return changed ? { ...file, items: updatedItems } : file;
        })
      );
    },
    [setFiles]
  );

  const handleClearTags = useCallback(
    (targetIds: string[]) => {
      const currentActiveFileId = activeFileIdRef.current;
      if (!currentActiveFileId || targetIds.length === 0) return;
      const currentValidationConfig = validationConfigRef.current;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== currentActiveFileId) return file;
          const updatedItems = clearTagsInItems(file.items, targetIds, currentValidationConfig);
          return updatedItems === file.items ? file : { ...file, items: updatedItems };
        })
      );
    },
    [setFiles]
  );

  return {
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
    handleClearTags,
  };
}
