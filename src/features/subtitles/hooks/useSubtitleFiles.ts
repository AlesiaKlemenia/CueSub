import {
  type StatusSort,
  type SubtitleEditorPatch,
  type SubtitleFile,
  type SubtitleItem,
  type SupportedEncoding,
  type ValidationRulesConfig,
} from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { type Dispatch, type SetStateAction, useState } from "react";

import { useFileStore } from "./useFileStore";
import { useSubtitleItemsManager } from "./useSubtitleItemsManager";
import { useSubtitleUploader } from "./useSubtitleUploader";

export interface UseSubtitleFilesReturn {
  files: SubtitleFile[];
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  activeFileId: string | null;
  activeFile: SubtitleFile | null;
  encoding: SupportedEncoding;
  statusSort: StatusSort;
  fileErrorMsg: string;
  fileWarningModal: { isOpen: boolean; title: string; message: string } | null;
  isUploading: boolean;
  setEncoding: (enc: SupportedEncoding) => void;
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
}

export function useSubtitleFiles(
  validationConfig: ValidationRulesConfig,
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
    isUploading,
    setIsUploading,
    handleDeleteFile,
    handleSwitchFile,
    handleClearAllFiles,
  } = useFileStore(onResetSelection, validationConfig);

  const { handleUploadFiles } = useSubtitleUploader({
    encoding,
    validationConfig,
    setFiles,
    setActiveFileId,
    setStatusSort,
    setFileErrorMsg,
    setFileWarningModal,
    setIsUploading,
    onResetSelection,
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
    handleClearTags,
  };
}
