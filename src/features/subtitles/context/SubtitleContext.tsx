import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { SubtitleFile, SubtitleItem, SubtitleStatus, ValidationRulesConfig } from "../../../types";
import { parseASS, parseSRT, parseVTT } from "../../../utils/subtitleParsers";
import { calculateStatus } from "../../../utils/validation";

interface SubtitleContextType {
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

const SubtitleContext = createContext<SubtitleContextType | undefined>(undefined);

const revalidateItems = (items: SubtitleItem[], config: ValidationRulesConfig): SubtitleItem[] => {
  return items.map((item) => {
    const ruleStatus = calculateStatus(item, config);
    if (item.status === "confirmed_sign" && ruleStatus !== "confirmed_sign") {
      return item;
    }
    return { ...item, status: ruleStatus };
  });
};

export const SubtitleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [files, setFiles] = useState<SubtitleFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [anchorItemId, setAnchorItemId] = useState<string | null>(null);
  const [encoding, setEncoding] = useState<"utf-8" | "windows-1251">("utf-8");
  const [statusSort, setStatusSort] = useState<"confirmed_sign" | "suspected" | null>(null);
  const [fileErrorMsg, setFileErrorMsg] = useState("");
  const [isMouseSelecting, setIsMouseSelecting] = useState(false);

  const [validationConfig, setValidationConfig] = useState<ValidationRulesConfig>({
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  });

  const prevConfigRef = useRef<ValidationRulesConfig>(validationConfig);
  const lastToggledIdRef = useRef<string | null>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) || null,
    [files, activeFileId]
  );

  const activeItem = useMemo(
    () => activeFile?.items.find((i) => i.id === selectedItemId) || null,
    [activeFile, selectedItemId]
  );

  const availableStyles = useMemo(() => {
    if (!activeFile) return [];
    const styles = activeFile.items.map((i) => i.style).filter(Boolean);
    return Array.from(new Set(styles));
  }, [activeFile]);

  const isAssFile = useMemo(
    () => activeFile?.name.toLowerCase().endsWith(".ass") || false,
    [activeFile]
  );

  useEffect(() => {
    const ruleWasEnabled =
      (validationConfig.uppercaseOnly && !prevConfigRef.current.uppercaseOnly) ||
      (validationConfig.containsTags && !prevConfigRef.current.containsTags) ||
      (validationConfig.sovetRomantica && !prevConfigRef.current.sovetRomantica);

    if (ruleWasEnabled) {
      setFiles((prevFiles) =>
        prevFiles.map((file) => ({
          ...file,
          items: revalidateItems(file.items, validationConfig),
        }))
      );
    }
    prevConfigRef.current = validationConfig;
  }, [validationConfig]);

  useEffect(() => {
    const handleGlobalMouseUp = (): void => {
      setIsMouseSelecting(false);
    };
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, []);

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
            setSelectedItemId(null);
            setSelectedItemIds([]);
            setAnchorItemId(null);
            setStatusSort(null);
          } catch (err) {
            console.error("Error reading file contents:", err);
            setFileErrorMsg(`Error reading file ${fileName}`);
          }
        };

        reader.readAsText(file, encoding);
      });
    },
    [encoding, validationConfig]
  );

  const handleDeleteFile = useCallback(
    (id: string): void => {
      setFiles((prev) => prev.filter((f) => f.id !== id));
      if (activeFileId === id) {
        setActiveFileId(null);
        setSelectedItemId(null);
        setSelectedItemIds([]);
        setAnchorItemId(null);
      }
    },
    [activeFileId]
  );

  const handleSwitchFile = useCallback((id: string): void => {
    setActiveFileId(id);
    setSelectedItemId(null);
    setSelectedItemIds([]);
    setAnchorItemId(null);
    setStatusSort(null);
  }, []);

  const handleRowMouseDown = useCallback(
    (item: SubtitleItem, e: React.MouseEvent): void => {
      if (!activeFile) return;
      if (e.button !== 0) return;

      const itemsList = activeFile.items;

      if (e.shiftKey && anchorItemId) {
        const anchorIdx = itemsList.findIndex((i) => i.id === anchorItemId);
        const clickedIdx = itemsList.findIndex((i) => i.id === item.id);
        if (anchorIdx !== -1 && clickedIdx !== -1) {
          const start = Math.min(anchorIdx, clickedIdx);
          const end = Math.max(anchorIdx, clickedIdx);
          const newSelected = itemsList.slice(start, end + 1).map((i) => i.id);
          setSelectedItemIds(newSelected);
          setSelectedItemId(item.id);
        }
      } else if (e.ctrlKey || e.metaKey) {
        if (selectedItemIds.includes(item.id)) {
          const newSelected = selectedItemIds.filter((id) => id !== item.id);
          setSelectedItemIds(newSelected);
          if (selectedItemId === item.id) {
            setSelectedItemId(newSelected.length > 0 ? newSelected[newSelected.length - 1] : null);
          }
        } else {
          const newSelected = [...selectedItemIds, item.id];
          setSelectedItemIds(newSelected);
          setSelectedItemId(item.id);
        }
        setAnchorItemId(item.id);
      } else {
        setIsMouseSelecting(true);
        setSelectedItemId(item.id);
        setSelectedItemIds([item.id]);
        setAnchorItemId(item.id);
      }
    },
    [activeFile, anchorItemId, selectedItemId, selectedItemIds]
  );

  const handleRowMouseEnter = useCallback(
    (item: SubtitleItem): void => {
      if (!isMouseSelecting || !anchorItemId || !activeFile) return;

      const itemsList = activeFile.items;
      const anchorIdx = itemsList.findIndex((i) => i.id === anchorItemId);
      const enteredIdx = itemsList.findIndex((i) => i.id === item.id);

      if (anchorIdx !== -1 && enteredIdx !== -1) {
        const start = Math.min(anchorIdx, enteredIdx);
        const end = Math.max(anchorIdx, enteredIdx);
        const newSelected = itemsList.slice(start, end + 1).map((i) => i.id);
        setSelectedItemIds(newSelected);
        setSelectedItemId(item.id);
      }
    },
    [activeFile, anchorItemId, isMouseSelecting]
  );

  const handleToggleStatus = useCallback(
    (id: string, isShift?: boolean) => {
      if (!activeFileId) return;
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id !== activeFileId) return file;

          const currentIndex = file.items.findIndex((item) => item.id === id);
          const targetItem = file.items[currentIndex];
          if (!targetItem) return file;

          const isCurrentlyChecked = targetItem.status === "confirmed_sign";
          const targetStatus: SubtitleStatus = isCurrentlyChecked ? "normal" : "confirmed_sign";

          if (selectedItemIds.includes(id)) {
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
    [activeFileId, selectedItemIds]
  );

  const handleConfirmRow = useCallback(
    (id: string) => {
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
    [activeFileId, selectedItemIds]
  );

  const handleIgnoreRow = useCallback(
    (id: string) => {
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
    [activeFileId, selectedItemIds]
  );

  const handleSaveEditor = useCallback(
    (updatedItem: SubtitleItem) => {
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
    [activeFileId, activeItem, selectedItemIds, validationConfig]
  );

  const value = {
    files,
    activeFileId,
    activeFile,
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    activeItem,
    encoding,
    validationConfig,
    statusSort,
    availableStyles,
    isAssFile,
    fileErrorMsg,
    isMouseSelecting,
    setEncoding,
    setValidationConfig,
    setStatusSort,
    setFileErrorMsg,
    setIsMouseSelecting,
    handleUploadFiles,
    handleDeleteFile,
    handleSwitchFile,
    handleRowMouseDown,
    handleRowMouseEnter,
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
    setSelectedItemId,
    setSelectedItemIds,
  };

  return <SubtitleContext.Provider value={value}>{children}</SubtitleContext.Provider>;
};

export const useSubtitles = (): SubtitleContextType => {
  const context = useContext(SubtitleContext);
  if (!context) {
    throw new Error("useSubtitles must be used within a SubtitleProvider");
  }
  return context;
};
