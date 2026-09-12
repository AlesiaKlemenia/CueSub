import { SubtitleItem, SubtitleStatus, ValidationRulesConfig } from "@types";
import { detectSystemLanguage, translations, TranslationSchema } from "@utils/i18n";
import { calculateStatus } from "@utils/validation";
import { useCallback, useEffect, useRef } from "react";

import { SubtitleContextType } from "../context/SubtitleContext.types";
import { useRowSelection } from "./useRowSelection";
import { useSubtitleDerivedState } from "./useSubtitleDerivedState";
import { useSubtitleFiles } from "./useSubtitleFiles";
import { useValidationRules } from "./useValidationRules";

/**
 * Revalidates items against current rules config, respecting manual overrides.
 * A "manual override" is when the user has explicitly set a status that differs from
 * what the rules engine would calculate. We track these via an overrides map.
 */
export const revalidateItems = (
  items: SubtitleItem[],
  config: ValidationRulesConfig,
  manualOverrides: Map<string, SubtitleStatus>
): SubtitleItem[] => {
  return items.map((item) => {
    // If user manually overrode this item, preserve their decision
    const override = manualOverrides.get(item.id);
    if (override !== undefined) {
      return item.status === override ? item : { ...item, status: override };
    }
    const ruleStatus = calculateStatus(item, config);
    return item.status === ruleStatus ? item : { ...item, status: ruleStatus };
  });
};

export const useSubtitlesState = (customT?: TranslationSchema): SubtitleContextType => {
  const t = customT ?? translations[detectSystemLanguage()];
  const { validationConfig, setValidationConfig } = useValidationRules();

  const prevConfigRef = useRef<ValidationRulesConfig>(validationConfig);
  const isFirstRender = useRef(true);

  /**
   * Tracks manual status overrides by item ID.
   * When user explicitly confirms/ignores/toggles a row, the override is recorded.
   * This ensures revalidation respects user decisions.
   */
  const manualOverridesRef = useRef<Map<string, SubtitleStatus>>(new Map());

  const selectionResetRef = useRef<() => void>(() => {});

  const {
    files,
    setFiles,
    activeFileId,
    activeFile,
    encoding,
    statusSort,
    fileErrorMsg,
    fileWarningModal,
    isUploading,
    isReencoding,
    setEncoding,
    setStatusSort,
    setFileErrorMsg,
    setFileWarningModal,
    setIsUploading,
    handleUploadFiles,
    handleDeleteFile,
    handleSwitchFile,
    handleClearAllFiles,
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
  } = useSubtitleFiles(validationConfig, () => selectionResetRef.current(), t);

  const {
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
  } = useRowSelection(activeFile);

  selectionResetRef.current = resetSelection;

  const { activeItem, availableStyles, availableActors, availableEffects, isAssFile } =
    useSubtitleDerivedState(activeFile, selectedItemId);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const changed =
      validationConfig.uppercaseOnly !== prevConfigRef.current.uppercaseOnly ||
      validationConfig.containsTags !== prevConfigRef.current.containsTags ||
      validationConfig.sovetRomantica !== prevConfigRef.current.sovetRomantica;

    if (changed) {
      setFiles((prevFiles) =>
        prevFiles.map((file) => ({
          ...file,
          items: revalidateItems(file.items, validationConfig, manualOverridesRef.current),
        }))
      );
      prevConfigRef.current = validationConfig;
    }
  }, [validationConfig, setFiles]);

  const onUploadFiles = useCallback(
    (fileList: FileList) => {
      handleUploadFiles(fileList);
      manualOverridesRef.current.clear();
    },
    [handleUploadFiles]
  );

  const onDeleteFile = useCallback(
    (id: string) => {
      handleDeleteFile(id);
      manualOverridesRef.current.clear();
    },
    [handleDeleteFile]
  );

  const onSwitchFile = useCallback(
    (id: string) => {
      handleSwitchFile(id);
      manualOverridesRef.current.clear();
    },
    [handleSwitchFile]
  );

  const onClearAllFiles = useCallback(() => {
    handleClearAllFiles();
    manualOverridesRef.current.clear();
  }, [handleClearAllFiles]);

  /** Records a manual override and delegates to the underlying handler */
  const onToggleStatus = useCallback(
    (id: string, isShift?: boolean) => {
      handleToggleStatus(id, selectedItemIds, isShift);
      // Record the toggle decision as manual override (toggle flips confirmed_sign <-> normal)
      const currentItem = activeFile?.items.find((i) => i.id === id);
      if (currentItem) {
        const newStatus: SubtitleStatus =
          currentItem.status === "confirmed_sign" ? "normal" : "confirmed_sign";
        manualOverridesRef.current.set(id, newStatus);
        if (isShift || selectedItemIds.length > 1) {
          const targets = selectedItemIds.includes(id) ? selectedItemIds : [id];
          for (const targetId of targets) {
            manualOverridesRef.current.set(targetId, newStatus);
          }
        }
      }
    },
    [handleToggleStatus, selectedItemIds, activeFile]
  );

  const onConfirmRow = useCallback(
    (id: string) => {
      handleConfirmRow(id, selectedItemIds);
      const targets = selectedItemIds.includes(id) ? selectedItemIds : [id];
      for (const targetId of targets) {
        const item = activeFile?.items.find((i) => i.id === targetId);
        if (item) {
          if (item.status === "suspected") {
            manualOverridesRef.current.set(targetId, "confirmed_sign");
          } else if (item.status === "confirmed_sign") {
            // Unmark: remove override to let rules engine decide
            manualOverridesRef.current.delete(targetId);
          }
        }
      }
    },
    [handleConfirmRow, selectedItemIds, activeFile]
  );

  const onIgnoreRow = useCallback(
    (id: string) => {
      handleIgnoreRow(id, selectedItemIds);
      const targets = selectedItemIds.includes(id) ? selectedItemIds : [id];
      for (const targetId of targets) {
        manualOverridesRef.current.set(targetId, "normal");
      }
    },
    [handleIgnoreRow, selectedItemIds]
  );

  const onSaveEditor = useCallback(
    (updatedItem: SubtitleItem) => {
      handleSaveEditor(updatedItem, activeItem, selectedItemIds);
    },
    [handleSaveEditor, activeItem, selectedItemIds]
  );

  return {
    files,
    activeFileId,
    activeFile,
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    activeItem,
    encoding,
    validationConfig,
    statusSort,
    availableStyles,
    availableActors,
    availableEffects,
    isAssFile,
    fileErrorMsg,
    fileWarningModal,
    isMouseSelecting,
    isUploading,
    isReencoding,
    setFiles,
    setEncoding,
    setValidationConfig,
    setStatusSort,
    setFileErrorMsg,
    setFileWarningModal,
    setIsMouseSelecting,
    setIsUploading,
    handleUploadFiles: onUploadFiles,
    handleDeleteFile: onDeleteFile,
    handleSwitchFile: onSwitchFile,
    handleClearAllFiles: onClearAllFiles,
    handleRowMouseDown,
    handleRowMouseEnter,
    handleToggleStatus: onToggleStatus,
    handleConfirmRow: onConfirmRow,
    handleIgnoreRow: onIgnoreRow,
    handleSaveEditor: onSaveEditor,
    setSelectedItemId,
    setSelectedItemIds,
  };
};
