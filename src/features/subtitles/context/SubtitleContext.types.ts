import {
  type StatusSort,
  type SubtitleEditorPatch,
  type SubtitleFile,
  type SubtitleItem,
  type SupportedEncoding,
  type ValidationRulesConfig,
} from "@types";
import { type Dispatch, type MouseEvent, type SetStateAction } from "react";

export interface SubtitleDataContextType {
  files: SubtitleFile[];
  activeFileId: string | null;
  activeFile: SubtitleFile | null;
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
  isUploading: boolean;
}

export interface SubtitleSelectionContextType {
  selectedItemId: string | null;
  selectedItemIds: string[];
  anchorItemId: string | null;
  isMouseSelecting: boolean;
  setSelectedItemId: Dispatch<SetStateAction<string | null>>;
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>;
  setAnchorItemId: Dispatch<SetStateAction<string | null>>;
  setIsMouseSelecting: Dispatch<SetStateAction<boolean>>;
  handleRowMouseDown: (item: SubtitleItem, e: MouseEvent, visibleItems?: SubtitleItem[]) => void;
  handleRowMouseEnter: (item: SubtitleItem, visibleItems?: SubtitleItem[]) => void;
  resetSelection: () => void;
}

export interface SubtitleActionsContextType {
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  setEncoding: (encoding: SupportedEncoding) => void;
  setValidationConfig: Dispatch<SetStateAction<ValidationRulesConfig>>;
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
  handleToggleStatus: (id: string, isShift?: boolean, visibleItems?: SubtitleItem[]) => void;
  handleConfirmRow: (id: string) => void;
  handleIgnoreRow: (id: string) => void;
  handleSaveEditor: (sourceItemId: string, patch: SubtitleEditorPatch) => void;
  /** Clears tags on selected rows, otherwise on the row open in the editor. */
  handleClearTags: () => void;
}

export type SubtitleContextType = SubtitleDataContextType &
  SubtitleSelectionContextType &
  SubtitleActionsContextType;
