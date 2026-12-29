import { type SubtitleItem, type ValidationRulesConfig } from "@types";
import { translations, type TranslationSchema } from "@utils/i18n";
import { useCallback, useEffect, useMemo, useRef } from "react";

import {
  type SubtitleActionsContextType,
  type SubtitleContextType,
  type SubtitleDataContextType,
  type SubtitleSelectionContextType,
} from "../context/SubtitleContext.types";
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

export interface SubtitleStateSlices {
  data: SubtitleDataContextType;
  selection: SubtitleSelectionContextType;
  actions: SubtitleActionsContextType;
  value: SubtitleContextType;
}

export const useSubtitleStateSlices = (customT?: TranslationSchema): SubtitleStateSlices => {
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
    handleToggleStatus: toggleStatusInFile,
    handleConfirmRow: confirmRowInFile,
    handleIgnoreRow: ignoreRowInFile,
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
    resetSelection,
  } = rowSelectionState;

  const { handleRowMouseDown, handleRowMouseEnter } = useRowSelectionControls(
    activeFile,
    rowSelectionState
  );

  const { activeItem, availableStyles, availableActors, availableEffects, isAssFile } =
    useSubtitleDerivedState(activeFile, selectedItemId);

  // The data slice must stay referentially stable when only the row selection changes.
  // `activeItem` is derived from selection, so it is exposed through a live getter that
  // reads the latest value without invalidating the memoized data context value.
  const activeItemRef = useRef<SubtitleItem | null>(activeItem);
  activeItemRef.current = activeItem;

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

  // Actions read the latest selection through a ref so they remain referentially stable.
  const selectionRef = useRef({
    selectedItemIds,
    activeItemId: activeItem?.id ?? null,
  });
  useEffect(() => {
    selectionRef.current = {
      selectedItemIds,
      activeItemId: activeItem?.id ?? null,
    };
  });

  const handleToggleStatus = useCallback(
    (id: string, isShift?: boolean, visibleItems?: SubtitleItem[]): void => {
      toggleStatusInFile(id, selectionRef.current.selectedItemIds, isShift, visibleItems);
    },
    [toggleStatusInFile]
  );

  const handleConfirmRow = useCallback(
    (id: string): void => {
      confirmRowInFile(id, selectionRef.current.selectedItemIds);
    },
    [confirmRowInFile]
  );

  const handleIgnoreRow = useCallback(
    (id: string): void => {
      ignoreRowInFile(id, selectionRef.current.selectedItemIds);
    },
    [ignoreRowInFile]
  );

  /**
   * Targets for "Clear tags": selected rows, otherwise the row open in the editor,
   * otherwise nothing.
   */
  const handleClearTags = useCallback((): void => {
    const { selectedItemIds: currentSelectedIds, activeItemId } = selectionRef.current;
    const targetIds =
      currentSelectedIds.length > 0 ? currentSelectedIds : activeItemId ? [activeItemId] : [];
    if (targetIds.length === 0) return;
    clearTagsInFile(targetIds);
  }, [clearTagsInFile]);

  const data = useMemo<SubtitleDataContextType>(
    () => ({
      files,
      activeFileId,
      activeFile,
      get activeItem(): SubtitleItem | null {
        return activeItemRef.current;
      },
      encoding,
      validationConfig,
      statusSort,
      availableStyles,
      availableActors,
      availableEffects,
      isAssFile,
      fileErrorMsg,
      fileWarningModal,
      isUploading,
    }),
    [
      files,
      activeFileId,
      activeFile,
      encoding,
      validationConfig,
      statusSort,
      availableStyles,
      availableActors,
      availableEffects,
      isAssFile,
      fileErrorMsg,
      fileWarningModal,
      isUploading,
    ]
  );

  const selection = useMemo<SubtitleSelectionContextType>(
    () => ({
      selectedItemId,
      selectedItemIds,
      anchorItemId,
      isMouseSelecting,
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId,
      setIsMouseSelecting,
      handleRowMouseDown,
      handleRowMouseEnter,
      resetSelection,
    }),
    [
      selectedItemId,
      selectedItemIds,
      anchorItemId,
      isMouseSelecting,
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId,
      setIsMouseSelecting,
      handleRowMouseDown,
      handleRowMouseEnter,
      resetSelection,
    ]
  );

  const actions = useMemo<SubtitleActionsContextType>(
    () => ({
      setFiles,
      setEncoding,
      setValidationConfig,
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
      handleClearTags,
    }),
    [
      setFiles,
      setEncoding,
      setValidationConfig,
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
      handleClearTags,
    ]
  );

  const value = useMemo<SubtitleContextType>(
    () => ({
      ...data,
      ...selection,
      ...actions,
    }),
    [data, selection, actions]
  );

  return { data, selection, actions, value };
};

export const useSubtitlesState = (customT?: TranslationSchema): SubtitleContextType => {
  return useSubtitleStateSlices(customT).value;
};
