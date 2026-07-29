import { SubtitleFile, SubtitleItem, ValidationRulesConfig } from "@types";
import { Dispatch, SetStateAction } from "react";

import { useFileStore } from "./useFileStore";
import { useSubtitleItemsManager } from "./useSubtitleItemsManager";
import { useSubtitleUploader } from "./useSubtitleUploader";

export interface UseSubtitleFilesReturn {
  files: SubtitleFile[];
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  activeFileId: string | null;
  activeFile: SubtitleFile | null;
  encoding: "utf-8" | "windows-1251";
  statusSort: "confirmed_sign" | "suspected" | null;
  fileErrorMsg: string;
  setEncoding: Dispatch<SetStateAction<"utf-8" | "windows-1251">>;
  setStatusSort: Dispatch<SetStateAction<"confirmed_sign" | "suspected" | null>>;
  setFileErrorMsg: (msg: string) => void;
  handleUploadFiles: (fileList: FileList) => void;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
  handleToggleStatus: (id: string, selectedItemIds: string[], isShift?: boolean) => void;
  handleConfirmRow: (id: string, selectedItemIds: string[]) => void;
  handleIgnoreRow: (id: string, selectedItemIds: string[]) => void;
  handleSaveEditor: (
    updatedItem: SubtitleItem,
    activeItem: SubtitleItem | null,
    selectedItemIds: string[]
  ) => void;
}

export function useSubtitleFiles(
  validationConfig: ValidationRulesConfig,
  onResetSelection: () => void
): UseSubtitleFilesReturn {
  const {
    files,
    setFiles,
    activeFileId,
    setActiveFileId,
    activeFile,
    encoding,
    setEncoding,
    statusSort,
    setStatusSort,
    fileErrorMsg,
    setFileErrorMsg,
    handleDeleteFile,
    handleSwitchFile,
  } = useFileStore(onResetSelection);

  const { handleUploadFiles } = useSubtitleUploader({
    encoding,
    validationConfig,
    setFiles,
    setActiveFileId,
    setStatusSort,
    setFileErrorMsg,
    onResetSelection,
  });

  const { handleToggleStatus, handleConfirmRow, handleIgnoreRow, handleSaveEditor } =
    useSubtitleItemsManager({
      activeFileId,
      setFiles,
      validationConfig,
    });

  return {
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
  };
}
