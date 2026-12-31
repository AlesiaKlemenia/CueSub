import {
  type StatusSort,
  type SubtitleEditorPatch,
  type SubtitleFile,
  type SubtitleItem,
} from "@types";
import { type Dispatch, type MouseEvent, type SetStateAction } from "react";

export interface SubtitleDataContextType {
  files: SubtitleFile[];
  activeFileId: string | null;
  activeFile: SubtitleFile | null;
  activeItem: SubtitleItem | null;
  statusSort: StatusSort;
  availableStyles: string[];
  availableActors: string[];
  availableEffects: string[];
  isAssFile: boolean;
  fileErrorMsg: string;
  fileWarningModal: { isOpen: boolean; title: string; message: string } | null;
  isUploading: boolean;
  canUndo: boolean;
  canRedo: boolean;
  historyRevision: number;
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
  commitFileChange: (fileId: string, updater: (file: SubtitleFile) => SubtitleFile) => void;
  confirmExportConversion: (fileIds?: string[]) => void;
  handleUndo: () => void;
  handleRedo: () => void;
}

export type SubtitleContextType = SubtitleDataContextType &
  SubtitleSelectionContextType &
  SubtitleActionsContextType;
