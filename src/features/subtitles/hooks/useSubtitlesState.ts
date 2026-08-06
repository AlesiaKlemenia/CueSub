import { SubtitleItem, ValidationRulesConfig } from "@types";
import { calculateStatus } from "@utils/validation";
import { useCallback, useEffect, useRef } from "react";

import { SubtitleContextType } from "../context/SubtitleContext.types";
import { useRowSelection } from "./useRowSelection";
import { useSubtitleDerivedState } from "./useSubtitleDerivedState";
import { useSubtitleFiles } from "./useSubtitleFiles";
import { useValidationRules } from "./useValidationRules";

const revalidateItems = (items: SubtitleItem[], config: ValidationRulesConfig): SubtitleItem[] => {
  return items.map((item) => {
    const ruleStatus = calculateStatus(item, config);
    // Preserve manual confirmed_sign status decisions
    if (item.status === "confirmed_sign" && ruleStatus !== "confirmed_sign") {
      return item;
    }
    return { ...item, status: ruleStatus };
  });
};

export const useSubtitlesState = (): SubtitleContextType => {
  const { validationConfig, setValidationConfig } = useValidationRules();

  const prevConfigRef = useRef<ValidationRulesConfig>(validationConfig);
  const isFirstRender = useRef(true);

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

  const { activeItem, availableStyles, isAssFile } = useSubtitleDerivedState(
    activeFile,
    selectedItemId
  );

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
    setFiles,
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
