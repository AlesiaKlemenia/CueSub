import { type SubtitleItem } from "@types";
import { translations, type TranslationSchema } from "@utils/i18n";
import { useCallback, useEffect, useMemo, useRef } from "react";

import {
  type SubtitleActionsContextType,
  type SubtitleContextType,
  type SubtitleDataContextType,
  type SubtitleSelectionContextType,
} from "../context/SubtitleContext.types";
import { useRowSelectionControls, useRowSelectionState } from "./useRowSelection";
import { useSubtitleDerivedState } from "./useSubtitleDerivedState";
import { useSubtitleFiles } from "./useSubtitleFiles";

export interface SubtitleStateSlices {
  data: SubtitleDataContextType;
  selection: SubtitleSelectionContextType;
  actions: SubtitleActionsContextType;
  value: SubtitleContextType;
}

export const useSubtitleStateSlices = (customT?: TranslationSchema): SubtitleStateSlices => {
  const t = customT ?? translations.en;

  const rowSelectionState = useRowSelectionState();

  const {
    files,
    activeFileId,
    activeFile,
    statusSort,
    fileErrorMsg,
    fileWarningModal,
    isUploading,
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
    commitFileChange,
    confirmExportConversion,
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    historyRevision,
  } = useSubtitleFiles(rowSelectionState.resetSelection, t);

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

  // After undo/redo (including upload-batch undo/redo) keep only selections that still exist.
  const handledHistoryRevisionRef = useRef(historyRevision);
  useEffect(() => {
    if (handledHistoryRevisionRef.current === historyRevision) return;
    handledHistoryRevisionRef.current = historyRevision;

    const existingIds = new Set(activeFile?.items.map((item) => item.id) ?? []);
    const nextSelectedIds = selectedItemIds.filter((id) => existingIds.has(id));
    const firstItemId = activeFile?.items[0]?.id ?? null;
    const nextSelectedItemId =
      selectedItemId !== null && existingIds.has(selectedItemId)
        ? selectedItemId
        : (nextSelectedIds[0] ?? firstItemId);
    const nextAnchorItemId =
      anchorItemId !== null && existingIds.has(anchorItemId)
        ? anchorItemId
        : (nextSelectedIds[0] ?? null);

    if (
      nextSelectedIds.length !== selectedItemIds.length ||
      nextSelectedIds.some((id, index) => id !== selectedItemIds[index])
    ) {
      setSelectedItemIds(nextSelectedIds);
    }
    if (nextSelectedItemId !== selectedItemId) {
      setSelectedItemId(nextSelectedItemId);
    }
    if (nextAnchorItemId !== anchorItemId) {
      setAnchorItemId(nextAnchorItemId);
    }
  }, [
    historyRevision,
    activeFile,
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    setSelectedItemId,
    setSelectedItemIds,
    setAnchorItemId,
  ]);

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
      statusSort,
      availableStyles,
      availableActors,
      availableEffects,
      isAssFile,
      fileErrorMsg,
      fileWarningModal,
      isUploading,
      canUndo,
      canRedo,
      historyRevision,
    }),
    [
      files,
      activeFileId,
      activeFile,
      statusSort,
      availableStyles,
      availableActors,
      availableEffects,
      isAssFile,
      fileErrorMsg,
      fileWarningModal,
      isUploading,
      canUndo,
      canRedo,
      historyRevision,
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
      commitFileChange,
      confirmExportConversion,
      handleUndo,
      handleRedo,
    }),
    [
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
      commitFileChange,
      confirmExportConversion,
      handleUndo,
      handleRedo,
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
