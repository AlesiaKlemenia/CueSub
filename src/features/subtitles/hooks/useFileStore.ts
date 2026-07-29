import { SubtitleFile } from "@types";
import { Dispatch, SetStateAction, useCallback, useState } from "react";

export interface UseFileStoreReturn {
  files: SubtitleFile[];
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  activeFileId: string | null;
  setActiveFileId: Dispatch<SetStateAction<string | null>>;
  activeFile: SubtitleFile | null;
  encoding: "utf-8" | "windows-1251";
  setEncoding: Dispatch<SetStateAction<"utf-8" | "windows-1251">>;
  statusSort: "confirmed_sign" | "suspected" | null;
  setStatusSort: Dispatch<SetStateAction<"confirmed_sign" | "suspected" | null>>;
  fileErrorMsg: string;
  setFileErrorMsg: (msg: string) => void;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
}

export function useFileStore(onResetSelection: () => void): UseFileStoreReturn {
  const [files, setFiles] = useState<SubtitleFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [encoding, setEncoding] = useState<"utf-8" | "windows-1251">("utf-8");
  const [statusSort, setStatusSort] = useState<"confirmed_sign" | "suspected" | null>(null);
  const [fileErrorMsg, setFileErrorMsg] = useState("");

  const activeFile = files.find((f) => f.id === activeFileId) || null;

  const handleDeleteFile = useCallback(
    (id: string): void => {
      setFiles((prev) => {
        const nextFiles = prev.filter((f) => f.id !== id);
        if (activeFileId === id) {
          if (nextFiles.length > 0) {
            setActiveFileId(nextFiles[nextFiles.length - 1].id);
          } else {
            setActiveFileId(null);
          }
          onResetSelection();
        }
        return nextFiles;
      });
    },
    [activeFileId, onResetSelection]
  );

  const handleSwitchFile = useCallback(
    (id: string): void => {
      setActiveFileId(id);
      onResetSelection();
      setStatusSort(null);
    },
    [onResetSelection]
  );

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
    handleDeleteFile,
    handleSwitchFile,
  };
}
