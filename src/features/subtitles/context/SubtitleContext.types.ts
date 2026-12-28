import {
  StatusSort,
  SubtitleEditorPatch,
  SubtitleFile,
  SubtitleItem,
  SupportedEncoding,
  ValidationRulesConfig,
} from "@types";
import { Dispatch, MouseEvent, SetStateAction } from "react";

export interface SubtitleContextType {
  files: SubtitleFile[];
  activeFileId: string | null;
  activeFile: SubtitleFile | null;
  selectedItemId: string | null;
  selectedItemIds: string[];
  anchorItemId: string | null;
  activeItem: SubtitleItem | null;
  encoding: SupportedEncoding;
  validationConfig: ValidationRulesConfig;
  statusSort: StatusSort;
  availableStyles: string[];
  availableActors: string[];
  availableEffects: string[];
  isAssFile: boolean;
  fileErrorMsg: string;
  fileWarningModal: { isOpen: boolean; title: string; message: string } | null;
  isMouseSelecting: boolean;
  isUploading: boolean;

  // Actions
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  setEncoding: (encoding: SupportedEncoding) => void;
  setValidationConfig: Dispatch<SetStateAction<ValidationRulesConfig>>;
  setStatusSort: Dispatch<SetStateAction<StatusSort>>;
  setFileErrorMsg: (msg: string) => void;
  setFileWarningModal: Dispatch<
    SetStateAction<{ isOpen: boolean; title: string; message: string } | null>
  >;
  setIsMouseSelecting: (val: boolean) => void;
  setIsUploading: (val: boolean) => void;

  handleUploadFiles: (fileList: FileList) => void;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
  handleClearAllFiles: () => void;
  handleRowMouseDown: (item: SubtitleItem, e: MouseEvent) => void;
  handleRowMouseEnter: (item: SubtitleItem) => void;
  handleToggleStatus: (id: string, isShift?: boolean, visibleItems?: SubtitleItem[]) => void;
  handleConfirmRow: (id: string) => void;
  handleIgnoreRow: (id: string) => void;
  handleSaveEditor: (sourceItemId: string, patch: SubtitleEditorPatch) => void;
  /** Clears tags on selected rows, otherwise on the row open in the editor. */
  handleClearTags: () => void;
  setSelectedItemId: (id: string | null) => void;
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>;
  setAnchorItemId: Dispatch<SetStateAction<string | null>>;
}
