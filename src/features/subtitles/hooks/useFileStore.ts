import { SubtitleFile, SubtitleItem } from "@types";
import { parseASS, parseSRT, parseVTT } from "@utils/subtitleParsers";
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
      if (id !== activeFileId) {
        setActiveFileId(id);
        onResetSelection();
      }
    },
    [activeFileId, onResetSelection]
  );

  const handleSetEncoding = useCallback(
    (newEncoding: SetStateAction<"utf-8" | "windows-1251">) => {
      setEncoding((prevEnc) => {
        const nextEnc = typeof newEncoding === "function" ? newEncoding(prevEnc) : newEncoding;
        if (nextEnc !== prevEnc && activeFileId) {
          setFiles((prevFiles) => {
            const active = prevFiles.find((f) => f.id === activeFileId);
            if (active && active.rawFile) {
              const extension = active.name.substring(active.name.lastIndexOf(".")).toLowerCase();
              active.rawFile
                .arrayBuffer()
                .then((buffer) => {
                  const decoder = new TextDecoder(nextEnc);
                  const content = decoder.decode(buffer);
                  let parsedItems: SubtitleItem[] = [];
                  if (extension === ".srt") {
                    parsedItems = parseSRT(content);
                  } else if (extension === ".vtt") {
                    parsedItems = parseVTT(content);
                  } else if (extension === ".ass") {
                    parsedItems = parseASS(content);
                  }
                  setFiles((latestFiles) =>
                    latestFiles.map((f) =>
                      f.id === activeFileId
                        ? {
                            ...f,
                            encoding: nextEnc,
                            items: parsedItems,
                          }
                        : f
                    )
                  );
                })
                .catch((err) => {
                  console.error("Error reading file on encoding change:", err);
                });

              return prevFiles.map((file) =>
                file.id === activeFileId ? { ...file, encoding: nextEnc } : file
              );
            }
            return prevFiles;
          });
        }
        return nextEnc;
      });
    },
    [activeFileId]
  );

  return {
    files,
    setFiles,
    activeFileId,
    setActiveFileId,
    activeFile,
    encoding,
    setEncoding: handleSetEncoding,
    statusSort,
    setStatusSort,
    fileErrorMsg,
    setFileErrorMsg,
    handleDeleteFile,
    handleSwitchFile,
  };
}
