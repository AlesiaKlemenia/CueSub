import {
  type StatusSort,
  type SubtitleEditorPatch,
  type SubtitleFile,
  type SubtitleItem,
} from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { type Dispatch, type SetStateAction, useState } from "react";

import { useFileStore } from "./useFileStore";
import { useSubtitleItemsManager } from "./useSubtitleItemsManager";
import { useSubtitleUploader } from "./useSubtitleUploader";

export interface UseSubtitleFilesReturn {
  files: SubtitleFile[];
  activeFileId: string | null;
  activeFile: SubtitleFile | null;
  statusSort: StatusSort;
  fileErrorMsg: string;
  fileWarningModal: { isOpen: boolean; title: string; message: string } | null;
  isUploading: boolean;
  setStatusSort: Dispatch<SetStateAction<StatusSort>>;
  setFileErrorMsg: (msg: string) => void;
  setFileWarningModal: Dispatch<
    SetStateAction<{ isOpen: boolean; title: string; message: string } | null>
  >;
  setIsUploading: (val: boolean) => void;
  handleUploadFiles: (fileList: FileList) => void;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
  handleClearAllFiles: () => void;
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
  commitFileChange: (fileId: string, updater: (file: SubtitleFile) => SubtitleFile) => void;
  confirmExportConversion: (fileIds?: string[]) => void;
  handleUndo: () => void;
  handleRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  historyRevision: number;
}

export function useSubtitleFiles(
  onResetSelection: () => void,
  t: TranslationSchema
): UseSubtitleFilesReturn {
  const [fileWarningModal, setFileWarningModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
  } | null>(null);

  const {
    files,
    activeFileId,
    activeFile,
    statusSort,
    setStatusSort,
    fileErrorMsg,
    setFileErrorMsg,
    isUploading,
    setIsUploading,
    handleDeleteFile,
    handleSwitchFile,
    handleClearAllFiles,
    commitFileChange,
    confirmExportConversion,
    uploadBatchComplete,
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    historyRevision,
  } = useFileStore(onResetSelection);

  const { handleUploadFiles } = useSubtitleUploader({
    uploadBatchComplete,
    setFileErrorMsg,
    setFileWarningModal,
    setIsUploading,
    t,
  });

  const {
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
    handleClearTags,
  } = useSubtitleItemsManager({
    activeFileId,
    commitFileChange,
  });

  return {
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
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
    handleClearTags,
    commitFileChange,
    confirmExportConversion,
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    historyRevision,
  };
}
