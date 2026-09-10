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

/**
 * Pure helper function to re-decode and re-parse an active subtitle file
 * using a newly selected encoding and recalculate validation status.
 */
export function reencodeActiveFile(
  files: SubtitleFile[],
  activeFileId: string | null,
  newEncoding: SupportedEncoding,
  validationConfig?: { uppercaseOnly: boolean; containsTags: boolean; sovetRomantica: boolean }
): SubtitleFile[] {
  if (!activeFileId) return files;

  return files.map((file) => {
    if (file.id !== activeFileId) {
      return file;
    }

    if (!file.rawBuffer) {
      return { ...file, encoding: newEncoding };
    }

    try {
      const decoder = new TextDecoder(newEncoding);
      const content = decoder.decode(file.rawBuffer);
      const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();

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

      return {
        ...file,
        encoding: newEncoding,
        items: validatedItems,
      };
    } catch (err) {
      console.error("Error re-encoding file:", err);
      return { ...file, encoding: newEncoding };
    }
  });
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

  /** Refs to avoid stale values in closures */
  const activeFileIdRef = useRef<string | null>(null);
  activeFileIdRef.current = activeFileId;

  const filesRef = useRef<SubtitleFile[]>([]);
  filesRef.current = files;

  const encodingRef = useRef<SupportedEncoding>(encoding);
  encodingRef.current = encoding;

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
      if (newEncoding === encodingRef.current) return;

      const currentActiveId = activeFileIdRef.current;
      if (!currentActiveId) {
        setEncodingState(newEncoding);
        return;
      }

      setIsReencoding(true);
      try {
        const nextFiles = reencodeActiveFile(
          filesRef.current,
          currentActiveId,
          newEncoding,
          validationConfig
        );
        setFiles(nextFiles);
        setEncodingState(newEncoding);
      } finally {
        setIsReencoding(false);
      }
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
