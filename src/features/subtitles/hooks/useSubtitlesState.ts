import { SubtitleEditorPatch, SubtitleItem, ValidationRulesConfig } from "@types";
import { translations, TranslationSchema } from "@utils/i18n";
import { useCallback, useEffect, useRef } from "react";

import { SubtitleContextType } from "../context/SubtitleContext.types";
import { resolveStatus } from "../utils/statusFsm";
import { useRowSelectionControls, useRowSelectionState } from "./useRowSelection";
import { useSubtitleDerivedState } from "./useSubtitleDerivedState";
import { useSubtitleFiles } from "./useSubtitleFiles";
import { useValidationRules } from "./useValidationRules";

/**
 * Revalidates items against the current rules config.
 * Explicit user decisions stored in `manualDecision` always take precedence.
 */
export const revalidateItems = (
  items: SubtitleItem[],
  config: ValidationRulesConfig
): SubtitleItem[] => {
  return items.map((item) => {
    const status = resolveStatus(item, config);
    return item.status === status ? item : { ...item, status };
  });
};

export const useSubtitlesState = (customT?: TranslationSchema): SubtitleContextType => {
  const t = customT ?? translations.en;
  const { validationConfig, setValidationConfig } = useValidationRules();

  const prevConfigRef = useRef<ValidationRulesConfig>(validationConfig);
  const isFirstRender = useRef(true);

  const rowSelectionState = useRowSelectionState();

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
    handleClearTags: clearTagsInFile,
  } = useSubtitleFiles(validationConfig, rowSelectionState.resetSelection, t);

  const {
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    isMouseSelecting,
    setSelectedItemId,
    setSelectedItemIds,
    setAnchorItemId,
    setIsMouseSelecting,
  } = rowSelectionState;

  const { handleRowMouseDown, handleRowMouseEnter } = useRowSelectionControls(
    activeFile,
    rowSelectionState
  );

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
          items: revalidateItems(file.items, validationConfig),
        }))
      );
      prevConfigRef.current = validationConfig;
    }
  }, [validationConfig, setFiles]);

  const onToggleStatus = useCallback(
    (id: string, isShift?: boolean, visibleItems?: SubtitleItem[]): void => {
      handleToggleStatus(id, selectedItemIds, isShift, visibleItems);
    },
    [handleToggleStatus, selectedItemIds]
  );

  const onConfirmRow = useCallback(
    (id: string): void => {
      handleConfirmRow(id, selectedItemIds);
    },
    [handleConfirmRow, selectedItemIds]
  );

  const onIgnoreRow = useCallback(
    (id: string): void => {
      handleIgnoreRow(id, selectedItemIds);
    },
    [handleIgnoreRow, selectedItemIds]
  );

  const onSaveEditor = useCallback(
    (sourceItemId: string, patch: SubtitleEditorPatch): void => {
      handleSaveEditor(sourceItemId, patch);
    },
    [handleSaveEditor]
  );

  /**
   * Targets for "Clear tags": selected rows, otherwise the row open in the editor,
   * otherwise nothing.
   */
  const handleClearTags = useCallback((): void => {
    const targetIds =
      selectedItemIds.length > 0 ? selectedItemIds : activeItem ? [activeItem.id] : [];
    if (targetIds.length === 0) return;
    clearTagsInFile(targetIds);
  }, [selectedItemIds, activeItem, clearTagsInFile]);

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
    setFiles,
    setEncoding,
    setValidationConfig,
    setStatusSort,
    setFileErrorMsg,
    setFileWarningModal,
    setIsMouseSelecting,
    setIsUploading,
    handleUploadFiles,
    handleDeleteFile,
    handleSwitchFile,
    handleClearAllFiles,
    handleRowMouseDown,
    handleRowMouseEnter,
    handleToggleStatus: onToggleStatus,
    handleConfirmRow: onConfirmRow,
    handleIgnoreRow: onIgnoreRow,
    handleSaveEditor: onSaveEditor,
    handleClearTags,
    setSelectedItemId,
    setSelectedItemIds,
    setAnchorItemId,
  };
};
