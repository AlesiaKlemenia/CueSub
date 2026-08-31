import { SubtitleFile, SubtitleItem, SupportedEncoding } from "@types";
import { parseASS, parseSRT, parseVTT } from "@utils/subtitleParsers";
import { calculateStatus } from "@utils/validation";
import { Dispatch, SetStateAction, useCallback, useMemo, useRef, useState } from "react";

export interface UseFileStoreReturn {
  files: SubtitleFile[];
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  activeFileId: string | null;
  setActiveFileId: Dispatch<SetStateAction<string | null>>;
  activeFile: SubtitleFile | null;
  encoding: SupportedEncoding;
  setEncoding: (enc: SupportedEncoding) => void;
  statusSort: "confirmed_sign" | "suspected" | null;
  setStatusSort: Dispatch<SetStateAction<"confirmed_sign" | "suspected" | null>>;
  fileErrorMsg: string;
  setFileErrorMsg: (msg: string) => void;
  isUploading: boolean;
  setIsUploading: (val: boolean) => void;
  isReencoding: boolean;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
  handleClearAllFiles: () => void;
}

export function useFileStore(
  onResetSelection: () => void,
  validationConfig?: { uppercaseOnly: boolean; containsTags: boolean; sovetRomantica: boolean }
): UseFileStoreReturn {
  const [files, setFiles] = useState<SubtitleFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [encoding, setEncodingState] = useState<SupportedEncoding>("utf-8");
  const [statusSort, setStatusSort] = useState<"confirmed_sign" | "suspected" | null>(null);
  const [fileErrorMsg, setFileErrorMsg] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isReencoding, setIsReencoding] = useState(false);

  /** Ref to avoid stale activeFileId in closures */
  const activeFileIdRef = useRef<string | null>(null);
  activeFileIdRef.current = activeFileId;

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) || null,
    [files, activeFileId]
  );

  const handleDeleteFile = useCallback(
    (id: string): void => {
      setFiles((prev) => {
        const nextFiles = prev.filter((f) => f.id !== id);
        // Use ref for current activeFileId to avoid stale closure
        if (activeFileIdRef.current === id) {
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
    [onResetSelection]
  );

  const handleSwitchFile = useCallback(
    (id: string): void => {
      if (id !== activeFileIdRef.current) {
        setActiveFileId(id);
        onResetSelection();
      }
    },
    [onResetSelection]
  );

  const handleClearAllFiles = useCallback((): void => {
    setFiles([]);
    setActiveFileId(null);
    onResetSelection();
  }, [onResetSelection]);

  const setEncoding = useCallback(
    (newEncoding: SupportedEncoding) => {
      setEncodingState((prevEnc) => {
        if (newEncoding === prevEnc) return prevEnc;

        const currentActiveFileId = activeFileIdRef.current;
        if (!currentActiveFileId) return newEncoding;

        // Start re-encoding asynchronously
        setIsReencoding(true);

        setFiles((prevFiles) => {
          const active = prevFiles.find((f) => f.id === currentActiveFileId);
          if (!active || !active.rawBuffer) {
            setIsReencoding(false);
            return prevFiles.map((file) =>
              file.id === currentActiveFileId ? { ...file, encoding: newEncoding } : file
            );
          }

          // Decode buffer with new encoding synchronously (TextDecoder is sync)
          try {
            const decoder = new TextDecoder(newEncoding);
            const content = decoder.decode(active.rawBuffer);
            const extension = active.name.substring(active.name.lastIndexOf(".")).toLowerCase();

            let parsedItems: SubtitleItem[] = [];
            if (extension === ".srt") {
              parsedItems = parseSRT(content);
            } else if (extension === ".vtt") {
              parsedItems = parseVTT(content);
            } else if (extension === ".ass") {
              parsedItems = parseASS(content);
            }

            // Re-validate items with current config
            const validatedItems = validationConfig
              ? parsedItems.map((item) => ({
                  ...item,
                  status: calculateStatus(item, validationConfig),
                }))
              : parsedItems;

            setIsReencoding(false);
            return prevFiles.map((f) =>
              f.id === currentActiveFileId
                ? {
                    ...f,
                    encoding: newEncoding,
                    items: validatedItems,
                  }
                : f
            );
          } catch (err) {
            console.error("Error re-encoding file:", err);
            setIsReencoding(false);
            return prevFiles.map((file) =>
              file.id === currentActiveFileId ? { ...file, encoding: newEncoding } : file
            );
          }
        });

        return newEncoding;
      });
    },
    [validationConfig]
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
    isUploading,
    setIsUploading,
    isReencoding,
    handleDeleteFile,
    handleSwitchFile,
    handleClearAllFiles,
  };
}
