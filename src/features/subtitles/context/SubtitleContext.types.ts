import { SubtitleFile, SubtitleItem, SupportedEncoding, ValidationRulesConfig } from "@types";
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
  statusSort: "confirmed_sign" | "suspected" | null;
  availableStyles: string[];
  availableActors: string[];
  availableEffects: string[];
  isAssFile: boolean;
  fileErrorMsg: string;
  isMouseSelecting: boolean;
  isUploading: boolean;
  isReencoding: boolean;

  // Actions
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  setEncoding: (encoding: SupportedEncoding) => void;
  setValidationConfig: Dispatch<SetStateAction<ValidationRulesConfig>>;
  setStatusSort: Dispatch<SetStateAction<"confirmed_sign" | "suspected" | null>>;
  setFileErrorMsg: (msg: string) => void;
  setIsMouseSelecting: (val: boolean) => void;
  setIsUploading: (val: boolean) => void;

  handleUploadFiles: (fileList: FileList) => void;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
  handleClearAllFiles: () => void;
  handleRowMouseDown: (item: SubtitleItem, e: MouseEvent) => void;
  handleRowMouseEnter: (item: SubtitleItem) => void;
  handleToggleStatus: (id: string, isShift?: boolean) => void;
  handleConfirmRow: (id: string) => void;
  handleIgnoreRow: (id: string) => void;
  handleSaveEditor: (updatedItem: SubtitleItem) => void;
  setSelectedItemId: (id: string | null) => void;
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>;
}
