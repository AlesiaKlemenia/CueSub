import React from "react";

import { SubtitleFile, SubtitleItem, ValidationRulesConfig } from "../../../types";

export interface SubtitleContextType {
  files: SubtitleFile[];
  activeFileId: string | null;
  activeFile: SubtitleFile | null;
  selectedItemId: string | null;
  selectedItemIds: string[];
  anchorItemId: string | null;
  activeItem: SubtitleItem | null;
  encoding: "utf-8" | "windows-1251";
  validationConfig: ValidationRulesConfig;
  statusSort: "confirmed_sign" | "suspected" | null;
  availableStyles: string[];
  isAssFile: boolean;
  fileErrorMsg: string;
  isMouseSelecting: boolean;

  // Actions
  setEncoding: (encoding: "utf-8" | "windows-1251") => void;
  setValidationConfig: React.Dispatch<React.SetStateAction<ValidationRulesConfig>>;
  setStatusSort: React.Dispatch<React.SetStateAction<"confirmed_sign" | "suspected" | null>>;
  setFileErrorMsg: (msg: string) => void;
  setIsMouseSelecting: (val: boolean) => void;

  handleUploadFiles: (fileList: FileList) => void;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
  handleRowMouseDown: (item: SubtitleItem, e: React.MouseEvent) => void;
  handleRowMouseEnter: (item: SubtitleItem) => void;
  handleToggleStatus: (id: string, isShift?: boolean) => void;
  handleConfirmRow: (id: string) => void;
  handleIgnoreRow: (id: string) => void;
  handleSaveEditor: (updatedItem: SubtitleItem) => void;
  setSelectedItemId: (id: string | null) => void;
  setSelectedItemIds: React.Dispatch<React.SetStateAction<string[]>>;
}
