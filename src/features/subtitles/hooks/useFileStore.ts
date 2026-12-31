import { type StatusSort, type SubtitleFile } from "@types";
import { generateId } from "@utils/idGenerator";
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

export const HISTORY_LIMIT = 100;

export interface FileHistoryState {
  past: HistoryEntry[];
  future: HistoryEntry[];
}

export interface FileSnapshotEntry {
  kind: "fileSnapshot";
  file: SubtitleFile;
}

export interface UploadBatchEntry {
  kind: "uploadBatch";
  batchId: string;
  files: SubtitleFile[];
  histories: Record<string, FileHistoryState>;
  activeBeforeId: string | null;
  activeAfterId: string;
}

export type HistoryEntry = FileSnapshotEntry | UploadBatchEntry;

export interface UseFileStoreReturn {
  files: SubtitleFile[];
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
  commitFileChange: (fileId: string, updater: (file: SubtitleFile) => SubtitleFile) => void;
  confirmExportConversion: (fileIds?: string[]) => void;
  uploadBatchComplete: (files: SubtitleFile[]) => void;
  handleUndo: () => void;
  handleRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  historyRevision: number;
}

interface FileStoreState {
  files: SubtitleFile[];
  activeFileId: string | null;
  histories: Record<string, FileHistoryState>;
  pendingUploadRedo: UploadBatchEntry | null;
  statusSort: StatusSort;
  selectionResetToken: number;
  historyRevision: number;
}

type FileStoreAction =
  | { type: "SET_ACTIVE_FILE_ID"; payload: SetStateAction<string | null> }
  | { type: "SET_STATUS_SORT"; payload: SetStateAction<StatusSort> }
  | {
      type: "APPLY_FILE_CHANGE";
      fileId: string;
      updater: (file: SubtitleFile) => SubtitleFile;
    }
  | { type: "CONFIRM_SUSPECTED_FOR_EXPORT"; fileIds?: string[] | undefined }
  | {
      type: "UPLOAD_BATCH_COMPLETE";
      batchId: string;
      files: SubtitleFile[];
      activeAfterId: string;
    }
  | { type: "UNDO"; fileId: string | null }
  | { type: "REDO"; fileId: string | null }
  | { type: "DELETE_FILE"; id: string }
  | { type: "SWITCH_FILE"; id: string }
  | { type: "CLEAR_ALL_FILES" };

const INITIAL_FILE_STORE_STATE: FileStoreState = {
  files: [],
  activeFileId: null,
  histories: {},
  pendingUploadRedo: null,
  statusSort: null,
  selectionResetToken: 0,
  historyRevision: 0,
};

const EMPTY_HISTORY: FileHistoryState = { past: [], future: [] };

function resolveSetStateAction<T>(prev: T, action: SetStateAction<T>): T {
  return typeof action === "function" ? (action as (value: T) => T)(prev) : action;
}

function isUploadBatchEntry(entry: HistoryEntry, batchId: string): entry is UploadBatchEntry {
  return entry.kind === "uploadBatch" && entry.batchId === batchId;
}

function limitEntries(entries: HistoryEntry[]): HistoryEntry[] {
  return entries.length > HISTORY_LIMIT ? entries.slice(-HISTORY_LIMIT) : entries;
}

function removeBatchFromHistory(history: FileHistoryState, batchId: string): FileHistoryState {
  const past = history.past.filter((entry) => !isUploadBatchEntry(entry, batchId));
  const future = history.future.filter((entry) => !isUploadBatchEntry(entry, batchId));
  if (past.length === history.past.length && future.length === history.future.length) {
    return history;
  }
  return { past, future };
}

function stripFileFromUploadBatch(
  entry: UploadBatchEntry,
  fileId: string
): UploadBatchEntry | null {
  const hasFile = entry.files.some((file) => file.id === fileId);
  const hasHistory = Object.prototype.hasOwnProperty.call(entry.histories, fileId);
  if (!hasFile && !hasHistory) return entry;

  const nextFiles = entry.files.filter((file) => file.id !== fileId);
  if (nextFiles.length === 0) return null;

  const nextHistories = { ...entry.histories };
  delete nextHistories[fileId];

  return {
    ...entry,
    files: nextFiles,
    histories: nextHistories,
  };
}

function stripFileFromHistory(history: FileHistoryState, fileId: string): FileHistoryState {
  let changed = false;

  const stripEntries = (entries: HistoryEntry[]): HistoryEntry[] => {
    const result: HistoryEntry[] = [];
    for (const entry of entries) {
      if (entry.kind !== "uploadBatch") {
        result.push(entry);
        continue;
      }
      const stripped = stripFileFromUploadBatch(entry, fileId);
      if (stripped !== entry) changed = true;
      if (stripped !== null) result.push(stripped);
    }
    return changed ? result : entries;
  };

  const past = stripEntries(history.past);
  const future = stripEntries(history.future);
  return changed ? { past, future } : history;
}

function applyFileChange(
  state: FileStoreState,
  fileId: string,
  updater: (file: SubtitleFile) => SubtitleFile
): FileStoreState {
  const index = state.files.findIndex((file) => file.id === fileId);
  if (index === -1) return state;

  const currentFile = state.files[index]!;
  const updatedFile = updater(currentFile);
  if (Object.is(updatedFile, currentFile)) return state;

  const history = state.histories[fileId] ?? EMPTY_HISTORY;
  const nextFiles = state.files.slice();
  nextFiles[index] = updatedFile;

  return {
    ...state,
    files: nextFiles,
    histories: {
      ...state.histories,
      [fileId]: {
        past: limitEntries([...history.past, { kind: "fileSnapshot", file: currentFile }]),
        future: [],
      },
    },
  };
}

function confirmSuspectedForExport(state: FileStoreState, fileIds?: string[]): FileStoreState {
  const targetIds = fileIds ? new Set(fileIds) : null;
  const nextHistories = { ...state.histories };
  let changed = false;

  const nextFiles = state.files.map((file) => {
    if (targetIds && !targetIds.has(file.id)) return file;
    if (!file.items.some((item) => item.status === "suspected")) return file;

    const updatedItems = file.items.map((item) =>
      item.status === "suspected"
        ? { ...item, status: "confirmed_sign" as const, manualDecision: "confirmed_sign" as const }
        : item
    );
    const updatedFile: SubtitleFile = { ...file, items: updatedItems };
    const history = nextHistories[file.id] ?? EMPTY_HISTORY;

    nextHistories[file.id] = {
      past: limitEntries([...history.past, { kind: "fileSnapshot", file }]),
      future: [],
    };
    changed = true;
    return updatedFile;
  });

  if (!changed) return state;

  return {
    ...state,
    files: nextFiles,
    histories: nextHistories,
  };
}

function undoFileSnapshot(
  state: FileStoreState,
  fileId: string,
  entry: FileSnapshotEntry,
  history: FileHistoryState
): FileStoreState {
  const index = state.files.findIndex((file) => file.id === fileId);
  if (index === -1) return state;

  const currentFile = state.files[index]!;
  const nextFiles = state.files.slice();
  nextFiles[index] = entry.file;

  return {
    ...state,
    files: nextFiles,
    histories: {
      ...state.histories,
      [fileId]: {
        past: history.past.slice(0, -1),
        future: limitEntries([...history.future, { kind: "fileSnapshot", file: currentFile }]),
      },
    },
    historyRevision: state.historyRevision + 1,
  };
}

function redoFileSnapshot(
  state: FileStoreState,
  fileId: string,
  entry: FileSnapshotEntry,
  history: FileHistoryState
): FileStoreState {
  const index = state.files.findIndex((file) => file.id === fileId);
  if (index === -1) return state;

  const currentFile = state.files[index]!;
  const nextFiles = state.files.slice();
  nextFiles[index] = entry.file;

  return {
    ...state,
    files: nextFiles,
    histories: {
      ...state.histories,
      [fileId]: {
        past: limitEntries([...history.past, { kind: "fileSnapshot", file: currentFile }]),
        future: history.future.slice(0, -1),
      },
    },
    historyRevision: state.historyRevision + 1,
  };
}

function undoUploadBatch(state: FileStoreState, entry: UploadBatchEntry): FileStoreState {
  const batchId = entry.batchId;
  const batchFileIds = new Set(entry.files.map((file) => file.id));
  const existingBatchFiles = state.files.filter((file) => batchFileIds.has(file.id));
  const existingBatchIds = new Set(existingBatchFiles.map((file) => file.id));

  const capturedHistories: Record<string, FileHistoryState> = {};
  const nextHistories: Record<string, FileHistoryState> = {};

  for (const [id, history] of Object.entries(state.histories)) {
    const cleaned = removeBatchFromHistory(history, batchId);
    if (existingBatchIds.has(id)) {
      capturedHistories[id] = cleaned;
    } else {
      nextHistories[id] = cleaned;
    }
  }

  for (const file of existingBatchFiles) {
    if (!capturedHistories[file.id]) {
      capturedHistories[file.id] = { past: [], future: [] };
    }
  }

  const remainingFiles = state.files.filter((file) => !existingBatchIds.has(file.id));
  const updatedEntry: UploadBatchEntry = {
    ...entry,
    files: entry.files.filter((file) => existingBatchIds.has(file.id)),
    histories: capturedHistories,
  };

  let nextActiveFileId: string | null = null;
  let pendingUploadRedo: UploadBatchEntry | null = null;

  if (remainingFiles.length > 0) {
    const activeBeforeExists =
      entry.activeBeforeId !== null &&
      remainingFiles.some((file) => file.id === entry.activeBeforeId);
    const nextActiveId = activeBeforeExists ? entry.activeBeforeId! : remainingFiles[0]!.id;
    nextActiveFileId = nextActiveId;
    const history = nextHistories[nextActiveId] ?? EMPTY_HISTORY;
    nextHistories[nextActiveId] = {
      past: history.past,
      future: limitEntries([...history.future, updatedEntry]),
    };
  } else {
    pendingUploadRedo = updatedEntry;
  }

  return {
    ...state,
    files: remainingFiles,
    activeFileId: nextActiveFileId,
    histories: nextHistories,
    pendingUploadRedo,
    historyRevision: state.historyRevision + 1,
  };
}

function redoUploadBatch(
  state: FileStoreState,
  entry: UploadBatchEntry,
  sourceFileId: string | null
): FileStoreState {
  const nextHistories = { ...state.histories };
  let pendingUploadRedo = state.pendingUploadRedo;

  if (sourceFileId === null) {
    pendingUploadRedo = null;
  } else {
    const sourceHistory = nextHistories[sourceFileId];
    if (!sourceHistory) return state;
    nextHistories[sourceFileId] = {
      past: sourceHistory.past,
      future: sourceHistory.future.slice(0, -1),
    };
  }

  const existingIds = new Set(state.files.map((file) => file.id));
  const filesToRestore = entry.files.filter((file) => !existingIds.has(file.id));
  if (filesToRestore.length === 0) {
    return {
      ...state,
      histories: nextHistories,
      pendingUploadRedo,
    };
  }

  const restoredIds = new Set(filesToRestore.map((file) => file.id));
  for (const file of filesToRestore) {
    const captured = entry.histories[file.id] ?? EMPTY_HISTORY;
    nextHistories[file.id] = {
      past: limitEntries([...captured.past, entry]),
      future: captured.future,
    };
  }

  const nextFiles = [...state.files, ...filesToRestore];
  const nextActiveFileId =
    restoredIds.has(entry.activeAfterId) ||
    nextFiles.some((file) => file.id === entry.activeAfterId)
      ? entry.activeAfterId
      : filesToRestore[0]!.id;

  return {
    ...state,
    files: nextFiles,
    activeFileId: nextActiveFileId,
    histories: nextHistories,
    pendingUploadRedo,
    historyRevision: state.historyRevision + 1,
  };
}

function deleteFile(state: FileStoreState, id: string): FileStoreState {
  if (!state.files.some((file) => file.id === id)) return state;

  const nextFiles = state.files.filter((file) => file.id !== id);
  const nextHistories: Record<string, FileHistoryState> = {};

  for (const [historyId, history] of Object.entries(state.histories)) {
    if (historyId === id) continue;
    nextHistories[historyId] = stripFileFromHistory(history, id);
  }

  let pendingUploadRedo = state.pendingUploadRedo;
  if (pendingUploadRedo) {
    const stripped = stripFileFromUploadBatch(pendingUploadRedo, id);
    pendingUploadRedo = stripped && stripped.files.length > 0 ? stripped : null;
  }

  const isActiveDeleted = state.activeFileId === id;
  if (!isActiveDeleted) {
    return {
      ...state,
      files: nextFiles,
      histories: nextHistories,
      pendingUploadRedo,
    };
  }

  const lastFile = nextFiles[nextFiles.length - 1];
  return {
    ...state,
    files: nextFiles,
    histories: nextHistories,
    pendingUploadRedo,
    activeFileId: lastFile ? lastFile.id : null,
    selectionResetToken: state.selectionResetToken + 1,
  };
}

export function subtitleReducer(state: FileStoreState, action: FileStoreAction): FileStoreState {
  switch (action.type) {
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

    case "APPLY_FILE_CHANGE":
      return applyFileChange(state, action.fileId, action.updater);

    case "CONFIRM_SUSPECTED_FOR_EXPORT":
      return confirmSuspectedForExport(state, action.fileIds);

    case "UPLOAD_BATCH_COMPLETE": {
      const firstFile = action.files[0];
      if (!firstFile) return state;

      const batchEntry: UploadBatchEntry = {
        kind: "uploadBatch",
        batchId: action.batchId,
        files: action.files,
        histories: {},
        activeBeforeId: state.activeFileId,
        activeAfterId: action.activeAfterId,
      };

      const nextHistories = { ...state.histories };
      for (const file of action.files) {
        nextHistories[file.id] = { past: [batchEntry], future: [] };
      }

      return {
        ...state,
        files: [...state.files, ...action.files],
        activeFileId: action.activeAfterId,
        histories: nextHistories,
        pendingUploadRedo: null,
        statusSort: null,
        selectionResetToken: state.selectionResetToken + 1,
      };
    }

    case "UNDO": {
      if (action.fileId === null || action.fileId !== state.activeFileId) return state;
      const history = state.histories[action.fileId];
      const entry = history?.past[history.past.length - 1];
      if (!history || !entry) return state;
      if (entry.kind === "fileSnapshot") {
        return undoFileSnapshot(state, action.fileId, entry, history);
      }
      return undoUploadBatch(state, entry);
    }

    case "REDO": {
      if (action.fileId === null) {
        if (state.activeFileId !== null || !state.pendingUploadRedo) return state;
        return redoUploadBatch(state, state.pendingUploadRedo, null);
      }
      if (action.fileId !== state.activeFileId) return state;
      const history = state.histories[action.fileId];
      const entry = history?.future[history.future.length - 1];
      if (!history || !entry) return state;
      if (entry.kind === "fileSnapshot") {
        return redoFileSnapshot(state, action.fileId, entry, history);
      }
      return redoUploadBatch(state, entry, action.fileId);
    }

    case "DELETE_FILE":
      return deleteFile(state, action.id);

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
        histories: {},
        pendingUploadRedo: null,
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

  const {
    files,
    activeFileId,
    histories,
    pendingUploadRedo,
    statusSort,
    selectionResetToken,
    historyRevision,
  } = state;

  const activeFile = useMemo(
    () => files.find((file) => file.id === activeFileId) ?? null,
    [files, activeFileId]
  );

  const activeHistory = activeFileId !== null ? histories[activeFileId] : undefined;
  const canUndo = activeFileId !== null && (activeHistory?.past.length ?? 0) > 0;
  const canRedo =
    activeFileId !== null ? (activeHistory?.future.length ?? 0) > 0 : pendingUploadRedo !== null;

  const handledResetTokenRef = useRef(selectionResetToken);

  useEffect(() => {
    if (handledResetTokenRef.current === selectionResetToken) return;
    handledResetTokenRef.current = selectionResetToken;
    onResetSelection();
  }, [selectionResetToken, onResetSelection]);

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

  const commitFileChange = useCallback(
    (fileId: string, updater: (file: SubtitleFile) => SubtitleFile): void => {
      dispatch({ type: "APPLY_FILE_CHANGE", fileId, updater });
    },
    []
  );

  const confirmExportConversion = useCallback((fileIds?: string[]): void => {
    dispatch({ type: "CONFIRM_SUSPECTED_FOR_EXPORT", fileIds });
  }, []);

  const uploadBatchComplete = useCallback((newFiles: SubtitleFile[]): void => {
    const firstFile = newFiles[0];
    if (!firstFile) return;
    dispatch({
      type: "UPLOAD_BATCH_COMPLETE",
      batchId: generateId(),
      files: newFiles,
      activeAfterId: firstFile.id,
    });
  }, []);

  const handleUndo = useCallback((): void => {
    dispatch({ type: "UNDO", fileId: activeFileId });
  }, [activeFileId]);

  const handleRedo = useCallback((): void => {
    dispatch({ type: "REDO", fileId: activeFileId });
  }, [activeFileId]);

  return {
    files,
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
    commitFileChange,
    confirmExportConversion,
    uploadBatchComplete,
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    historyRevision,
  };
}
