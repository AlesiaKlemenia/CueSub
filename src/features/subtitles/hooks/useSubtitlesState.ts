import { useCallback, useEffect, useMemo, useRef } from "react";

import { SubtitleItem, ValidationRulesConfig } from "../../../types";
import { calculateStatus } from "../../../utils/validation";
import { SubtitleContextType } from "../context/SubtitleContext.types";
import { useRowSelection } from "./useRowSelection";
import { useSubtitleFiles } from "./useSubtitleFiles";
import { useValidationRules } from "./useValidationRules";

const revalidateItems = (items: SubtitleItem[], config: ValidationRulesConfig): SubtitleItem[] => {
  return items.map((item) => {
    const ruleStatus = calculateStatus(item, config);
    if (item.status === "confirmed_sign" && ruleStatus !== "confirmed_sign") {
      return item;
    }
    return { ...item, status: ruleStatus };
  });
};

export const useSubtitlesState = (): SubtitleContextType => {
  const { validationConfig, setValidationConfig, checkRuleWasEnabled } = useValidationRules();

  const selectionResetRef = useRef<() => void>(() => {});

  const {
    files,
    setFiles,
    activeFileId,
    activeFile,
    encoding,
    statusSort,
    fileErrorMsg,
    setEncoding,
    setStatusSort,
    setFileErrorMsg,
    handleUploadFiles,
    handleDeleteFile,
    handleSwitchFile,
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
  } = useSubtitleFiles(validationConfig, () => selectionResetRef.current());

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

  const activeItem = useMemo(
    () => activeFile?.items.find((i) => i.id === selectedItemId) || null,
    [activeFile, selectedItemId]
  );

  const availableStyles = useMemo(() => {
    if (!activeFile) return [];
    const styles = activeFile.items.map((i) => i.style).filter(Boolean);
    return Array.from(new Set(styles));
  }, [activeFile]);

  const isAssFile = useMemo(
    () => activeFile?.name.toLowerCase().endsWith(".ass") || false,
    [activeFile]
  );

  useEffect(() => {
    if (checkRuleWasEnabled()) {
      setFiles((prevFiles) =>
        prevFiles.map((file) => ({
          ...file,
          items: revalidateItems(file.items, validationConfig),
        }))
      );
    }
  }, [validationConfig, checkRuleWasEnabled, setFiles]);

  const onToggleStatus = useCallback(
    (id: string, isShift?: boolean) => {
      handleToggleStatus(id, selectedItemIds, isShift);
    },
    [handleToggleStatus, selectedItemIds]
  );

  const onConfirmRow = useCallback(
    (id: string) => {
      handleConfirmRow(id, selectedItemIds);
    },
    [handleConfirmRow, selectedItemIds]
  );

  const onIgnoreRow = useCallback(
    (id: string) => {
      handleIgnoreRow(id, selectedItemIds);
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
    isAssFile,
    fileErrorMsg,
    isMouseSelecting,
    setEncoding,
    setValidationConfig,
    setStatusSort,
    setFileErrorMsg,
    setIsMouseSelecting,
    handleUploadFiles,
    handleDeleteFile,
    handleSwitchFile,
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
