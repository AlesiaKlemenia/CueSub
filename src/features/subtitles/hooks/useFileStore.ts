import {
  type StatusSort,
  type SubtitleFile,
  type SubtitleItem,
  type SupportedEncoding,
  type ValidationRulesConfig,
} from "@types";
import { getExtension } from "@utils/fileExtension";
import { parseASS, parseSRT, parseVTT } from "@utils/subtitleParsers";
import { calculateStatus } from "@utils/validation";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";

export interface UseFileStoreReturn {
  files: SubtitleFile[];
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  activeFileId: string | null;
  setActiveFileId: Dispatch<SetStateAction<string | null>>;
  activeFile: SubtitleFile | null;
  encoding: SupportedEncoding;
  setEncoding: (enc: SupportedEncoding) => void;
  statusSort: StatusSort;
  setStatusSort: Dispatch<SetStateAction<StatusSort>>;
  fileErrorMsg: string;
  setFileErrorMsg: (msg: string) => void;
  isUploading: boolean;
  setIsUploading: (val: boolean) => void;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
  handleClearAllFiles: () => void;
}

/**
 * Pure helper function to re-decode and re-parse an active subtitle file
 * using a newly selected encoding and recalculate validation status.
 */
export function reencodeActiveFile(
  files: SubtitleFile[],
  activeFileId: string | null,
  newEncoding: SupportedEncoding,
  validationConfig?: ValidationRulesConfig
): SubtitleFile[] {
  if (!activeFileId) return files;

  return files.map((file) => {
    if (file.id !== activeFileId) {
      return file;
    }

    if (!file.rawBuffer) {
      console.warn(
        `[CueSub] Cannot change encoding of "${file.name}": original file buffer is missing.`
      );
      return file;
    }

    try {
      const decoder = new TextDecoder(newEncoding);
      const content = decoder.decode(file.rawBuffer);
      const extension = getExtension(file.name);

      let parsedItems: SubtitleItem[] = [];
      if (extension === ".srt") {
        parsedItems = parseSRT(content);
      } else if (extension === ".vtt") {
        parsedItems = parseVTT(content);
      } else if (extension === ".ass") {
        parsedItems = parseASS(content, file.name);
      }

      // Re-validate items with current config
      const validatedItems = validationConfig
        ? parsedItems.map((item) => ({
            ...item,
            status: calculateStatus(item, validationConfig),
          }))
        : parsedItems;

      return {
        ...file,
        encoding: newEncoding,
        items: validatedItems,
      };
    } catch (err) {
      console.error("Error re-encoding file:", err);
      return file;
    }
  });
}

interface FileStoreState {
  files: SubtitleFile[];
  activeFileId: string | null;
  defaultEncoding: SupportedEncoding;
  statusSort: StatusSort;
  selectionResetToken: number;
}

type FileStoreAction =
  | { type: "SET_FILES"; payload: SetStateAction<SubtitleFile[]> }
  | { type: "SET_ACTIVE_FILE_ID"; payload: SetStateAction<string | null> }
  | { type: "SET_STATUS_SORT"; payload: SetStateAction<StatusSort> }
  | { type: "DELETE_FILE"; id: string }
  | { type: "SWITCH_FILE"; id: string }
  | { type: "CLEAR_ALL_FILES" }
  | {
      type: "SET_ENCODING";
      encoding: SupportedEncoding;
      validationConfig?: ValidationRulesConfig | undefined;
    };

const INITIAL_FILE_STORE_STATE: FileStoreState = {
  files: [],
  activeFileId: null,
  defaultEncoding: "utf-8",
  statusSort: null,
  selectionResetToken: 0,
};

function resolveSetStateAction<T>(prev: T, action: SetStateAction<T>): T {
  return typeof action === "function" ? (action as (value: T) => T)(prev) : action;
}

export function subtitleReducer(state: FileStoreState, action: FileStoreAction): FileStoreState {
  switch (action.type) {
    case "SET_FILES":
      return {
        ...state,
        files: resolveSetStateAction(state.files, action.payload),
      };

    case "SET_ACTIVE_FILE_ID": {
      const nextActiveFileId = resolveSetStateAction(state.activeFileId, action.payload);
      if (nextActiveFileId === state.activeFileId) return state;
      return {
        ...state,
        activeFileId: nextActiveFileId,
      };
    }

    case "SET_STATUS_SORT":
      return {
        ...state,
        statusSort: resolveSetStateAction(state.statusSort, action.payload),
      };

    case "DELETE_FILE": {
      if (!state.files.some((file) => file.id === action.id)) return state;

      const nextFiles = state.files.filter((file) => file.id !== action.id);
      if (state.activeFileId !== action.id) {
        return {
          ...state,
          files: nextFiles,
        };
      }

      const lastFile = nextFiles[nextFiles.length - 1];
      const nextActiveFileId = lastFile ? lastFile.id : null;
      return {
        ...state,
        files: nextFiles,
        activeFileId: nextActiveFileId,
        selectionResetToken: state.selectionResetToken + 1,
      };
    }

    case "SWITCH_FILE": {
      if (state.activeFileId === action.id) return state;
      return {
        ...state,
        activeFileId: action.id,
        selectionResetToken: state.selectionResetToken + 1,
      };
    }

    case "CLEAR_ALL_FILES":
      return {
        ...state,
        files: [],
        activeFileId: null,
        selectionResetToken: state.selectionResetToken + 1,
      };

    case "SET_ENCODING": {
      const activeFile = state.files.find((file) => file.id === state.activeFileId) ?? null;
      const currentEncoding = activeFile?.encoding ?? state.defaultEncoding;
      if (action.encoding === currentEncoding) return state;

      if (!activeFile) {
        return {
          ...state,
          defaultEncoding: action.encoding,
        };
      }

      const nextFiles = reencodeActiveFile(
        state.files,
        activeFile.id,
        action.encoding,
        action.validationConfig
      );
      const nextActiveFile = nextFiles.find((file) => file.id === activeFile.id) ?? null;

      // Missing rawBuffer or decoding error leaves the file (and its encoding) unchanged.
      if (nextActiveFile === activeFile) return state;

      return {
        ...state,
        files: nextFiles,
        selectionResetToken: state.selectionResetToken + 1,
      };
    }

    default:
      return state;
  }
}

export function useFileStore(
  onResetSelection: () => void,
  validationConfig?: ValidationRulesConfig
): UseFileStoreReturn {
  const [state, dispatch] = useReducer(subtitleReducer, INITIAL_FILE_STORE_STATE);
  const [fileErrorMsg, setFileErrorMsg] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const { files, activeFileId, defaultEncoding, statusSort, selectionResetToken } = state;

  const activeFile = useMemo(
    () => files.find((file) => file.id === activeFileId) ?? null,
    [files, activeFileId]
  );

  const encoding = activeFile?.encoding ?? defaultEncoding;

  const handledResetTokenRef = useRef(selectionResetToken);

  useEffect(() => {
    if (handledResetTokenRef.current === selectionResetToken) return;
    handledResetTokenRef.current = selectionResetToken;
    onResetSelection();
  }, [selectionResetToken, onResetSelection]);

  const setFiles = useCallback<Dispatch<SetStateAction<SubtitleFile[]>>>((action) => {
    dispatch({ type: "SET_FILES", payload: action });
  }, []);

  const setActiveFileId = useCallback<Dispatch<SetStateAction<string | null>>>((action) => {
    dispatch({ type: "SET_ACTIVE_FILE_ID", payload: action });
  }, []);

  const setStatusSort = useCallback<Dispatch<SetStateAction<StatusSort>>>((action) => {
    dispatch({ type: "SET_STATUS_SORT", payload: action });
  }, []);

  const handleDeleteFile = useCallback((id: string): void => {
    dispatch({ type: "DELETE_FILE", id });
  }, []);

  const handleSwitchFile = useCallback((id: string): void => {
    dispatch({ type: "SWITCH_FILE", id });
  }, []);

  const handleClearAllFiles = useCallback((): void => {
    dispatch({ type: "CLEAR_ALL_FILES" });
  }, []);

  const validationConfigRef = useRef(validationConfig);
  useEffect(() => {
    validationConfigRef.current = validationConfig;
  }, [validationConfig]);

  const setEncoding = useCallback((newEncoding: SupportedEncoding): void => {
    dispatch({
      type: "SET_ENCODING",
      encoding: newEncoding,
      validationConfig: validationConfigRef.current,
    });
  }, []);

  return {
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
  };
}
