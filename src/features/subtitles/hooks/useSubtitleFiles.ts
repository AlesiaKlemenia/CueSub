import { useCallback, useRef, useState } from "react";

import { SubtitleFile, SubtitleItem, SubtitleStatus, ValidationRulesConfig } from "../../../types";
import { parseASS, parseSRT, parseVTT } from "../../../utils/subtitleParsers";
import { calculateStatus } from "../../../utils/validation";

export interface UseSubtitleFilesReturn {
  files: SubtitleFile[];
  setFiles: React.Dispatch<React.SetStateAction<SubtitleFile[]>>;
  activeFileId: string | null;
  activeFile: SubtitleFile | null;
  encoding: "utf-8" | "windows-1251";
  statusSort: "confirmed_sign" | "suspected" | null;
  fileErrorMsg: string;
  setEncoding: React.Dispatch<React.SetStateAction<"utf-8" | "windows-1251">>;
  setStatusSort: React.Dispatch<React.SetStateAction<"confirmed_sign" | "suspected" | null>>;
  setFileErrorMsg: (msg: string) => void;
  handleUploadFiles: (fileList: FileList) => void;
  handleDeleteFile: (id: string) => void;
  handleSwitchFile: (id: string) => void;
  handleToggleStatus: (id: string, selectedItemIds: string[], isShift?: boolean) => void;
  handleConfirmRow: (id: string, selectedItemIds: string[]) => void;
  handleIgnoreRow: (id: string, selectedItemIds: string[]) => void;
  handleSaveEditor: (
    updatedItem: SubtitleItem,
    activeItem: SubtitleItem | null,
    selectedItemIds: string[]
  ) => void;
}

export function useSubtitleFiles(
  validationConfig: ValidationRulesConfig,
  onResetSelection: () => void
): UseSubtitleFilesReturn {
  const [files, setFiles] = useState<SubtitleFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [encoding, setEncoding] = useState<"utf-8" | "windows-1251">("utf-8");
  const [statusSort, setStatusSort] = useState<"confirmed_sign" | "suspected" | null>(null);
  const [fileErrorMsg, setFileErrorMsg] = useState("");

  const lastToggledIdRef = useRef<string | null>(null);

  const activeFile = files.find((f) => f.id === activeFileId) || null;

  const handleUploadFiles = useCallback(
    (fileList: FileList) => {
      setFileErrorMsg("");
      Array.from(fileList).forEach((file) => {
        const fileName = file.name;
        const extension = fileName.substring(fileName.lastIndexOf(".")).toLowerCase();

        if (![".srt", ".vtt", ".ass"].includes(extension)) {
          setFileErrorMsg(
            `The ${extension} format is not supported. Please use .srt, .vtt, or .ass files.`
          );
          return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            let parsedItems: SubtitleItem[] = [];

            if (extension === ".srt") {
              parsedItems = parseSRT(content);
            } else if (extension === ".vtt") {
              parsedItems = parseVTT(content);
            } else if (extension === ".ass") {
              parsedItems = parseASS(content);
            }

            const validatedItems = parsedItems.map((item) => ({
              ...item,
              status: calculateStatus(item, validationConfig),
            }));

            const newFile: SubtitleFile = {
              id: Math.random().toString(36).substring(2, 9),
              name: fileName,
              items: validatedItems,
              encoding,
            };

            setFiles((prev) => [...prev, newFile]);
            setActiveFileId(newFile.id);
            onResetSelection();
            setStatusSort(null);
          } catch (err) {
            console.error("Error reading file contents:", err);
            setFileErrorMsg(`Error reading file ${fileName}`);
          }
        };

        reader.readAsText(file, encoding);
      });
    },
    [encoding, validationConfig, onResetSelection]
  );

  const handleDeleteFile = useCallback(
    (id: string): void => {
      setFiles((prev) => prev.filter((f) => f.id !== id));
      if (activeFileId === id) {
        setActiveFileId(null);
        onResetSelection();
      }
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

  const handleToggleStatus = useCallback(
    (id: string, selectedItemIds: string[], isShift?: boolean) => {
      if (!activeFileId) return;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;

          const currentIndex = file.items.findIndex((item) => item.id === id);
          const targetItem = file.items[currentIndex];
          if (!targetItem) return file;

          const isCurrentlyChecked = targetItem.status === "confirmed_sign";
          const targetStatus: SubtitleStatus = isCurrentlyChecked ? "normal" : "confirmed_sign";

          const isTargetSelected = selectedItemIds.includes(id);

          if (isTargetSelected && selectedItemIds.length > 1) {
            const updatedItems = file.items.map((item) => {
              if (selectedItemIds.includes(item.id)) {
                return { ...item, status: targetStatus };
              }
              return item;
            });
            return { ...file, items: updatedItems };
          }

          const lastIndex = lastToggledIdRef.current
            ? file.items.findIndex((item) => item.id === lastToggledIdRef.current)
            : -1;

          if (isShift && lastIndex !== -1 && currentIndex !== lastIndex) {
            const start = Math.min(currentIndex, lastIndex);
            const end = Math.max(currentIndex, lastIndex);

            const updatedItems = file.items.map((item, idx) => {
              if (idx >= start && idx <= end) {
                return { ...item, status: targetStatus };
              }
              return item;
            });

            return { ...file, items: updatedItems };
          } else {
            const updatedItems = file.items.map((item) => {
              if (item.id !== id) return item;
              return { ...item, status: targetStatus };
            });

            return { ...file, items: updatedItems };
          }
        })
      );
      lastToggledIdRef.current = id;
    },
    [activeFileId]
  );

  const handleConfirmRow = useCallback(
    (id: string, selectedItemIds: string[]) => {
      if (!activeFileId) return;
      const targets = selectedItemIds.includes(id) ? selectedItemIds : [id];
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          return {
            ...file,
            items: file.items.map((item) => {
              if (!targets.includes(item.id)) return item;
              if (item.status === "suspected") {
                return { ...item, status: "confirmed_sign" };
              }
              return item;
            }),
          };
        })
      );
    },
    [activeFileId]
  );

  const handleIgnoreRow = useCallback(
    (id: string, selectedItemIds: string[]) => {
      if (!activeFileId) return;
      const targets = selectedItemIds.includes(id) ? selectedItemIds : [id];
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          return {
            ...file,
            items: file.items.map((item) => {
              if (!targets.includes(item.id)) return item;
              return { ...item, status: "normal" };
            }),
          };
        })
      );
    },
    [activeFileId]
  );

  const handleSaveEditor = useCallback(
    (updatedItem: SubtitleItem, activeItem: SubtitleItem | null, selectedItemIds: string[]) => {
      if (!activeFileId || !activeItem) return;

      const changedField = (Object.keys(updatedItem) as Array<keyof SubtitleItem>).find(
        (key) => updatedItem[key] !== activeItem[key]
      );

      if (!changedField) return;
      const newValue = updatedItem[changedField];

      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;
          return {
            ...file,
            items: file.items.map((item) => {
              if (selectedItemIds.includes(item.id)) {
                const updated = { ...item, [changedField]: newValue };
                const freshStatus = calculateStatus(updated, validationConfig);
                return { ...updated, status: freshStatus };
              }
              return item;
            }),
          };
        })
      );
    },
    [activeFileId, validationConfig]
  );

  return {
    files,
    setFiles,
    activeFileId,
    activeFile,
    encoding,
    statusSort,
    fileErrorMsg,
    setEncoding,
    setStatusSort,
    setFileErrorMsg,
    handleUploadFiles,
    handleDeleteFile,
    handleSwitchFile,
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
  };
}
