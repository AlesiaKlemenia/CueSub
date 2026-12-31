import { type StatusSort, type SubtitleFile } from "@types";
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

interface FileStoreState {
  files: SubtitleFile[];
  activeFileId: string | null;
  statusSort: StatusSort;
  selectionResetToken: number;
}

type FileStoreAction =
  | { type: "SET_FILES"; payload: SetStateAction<SubtitleFile[]> }
  | { type: "SET_ACTIVE_FILE_ID"; payload: SetStateAction<string | null> }
  | { type: "SET_STATUS_SORT"; payload: SetStateAction<StatusSort> }
  | { type: "DELETE_FILE"; id: string }
  | { type: "SWITCH_FILE"; id: string }
  | { type: "CLEAR_ALL_FILES" };

const INITIAL_FILE_STORE_STATE: FileStoreState = {
  files: [],
  activeFileId: null,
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

    default:
      return state;
  }
}

export function useFileStore(onResetSelection: () => void): UseFileStoreReturn {
  const [state, dispatch] = useReducer(subtitleReducer, INITIAL_FILE_STORE_STATE);
  const [fileErrorMsg, setFileErrorMsg] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const { files, activeFileId, statusSort, selectionResetToken } = state;

  const activeFile = useMemo(
    () => files.find((file) => file.id === activeFileId) ?? null,
    [files, activeFileId]
  );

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

  return {
    files,
    setFiles,
    activeFileId,
    setActiveFileId,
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
  };
}
