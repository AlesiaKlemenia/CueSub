import { UploadCloud } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ContactModal } from "./components/ContactModal";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Header } from "./components/Header";
import { RulesSettingsModal } from "./components/RulesSettingsModal";
import { Sidebar } from "./components/Sidebar";
import { SubtitleEditor } from "./components/SubtitleEditor";
import { SubtitleTable } from "./components/SubtitleTable";
import { WarningModal } from "./components/WarningModal";
import { SubtitleFile, SubtitleItem, SubtitleStatus, ValidationRulesConfig } from "./types";
import { parseASS, parseSRT, parseVTT } from "./utils/subtitleParsers";
import { calculateStatus, stripTags } from "./utils/validation";

// Recalculates status for all items when rules config changes
const revalidateItems = (items: SubtitleItem[], config: ValidationRulesConfig): SubtitleItem[] => {
  return items.map((item) => {
    const ruleStatus = calculateStatus(item, config);

    // Preserve manual 'confirmed_sign' check if it was checked manually
    // (i.e. it was confirmed_sign but the rules don't calculate it as such)
    if (item.status === "confirmed_sign" && ruleStatus !== "confirmed_sign") {
      return item;
    }

    return { ...item, status: ruleStatus };
  });
};

const App = (): React.JSX.Element => {
  const [files, setFiles] = useState<SubtitleFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [anchorItemId, setAnchorItemId] = useState<string | null>(null);
  const [encoding, setEncoding] = useState<"utf-8" | "windows-1251">("utf-8");
  const [darkMode, setDarkMode] = useState(true);
  const [statusSort, setStatusSort] = useState<"confirmed_sign" | "suspected" | null>(null);
  const [warningOpen, setWarningOpen] = useState(false);
  const sidebarWidth = 280;
  const [sidebarVisible, setSidebarVisible] = useState(true);

  // Validation Rules Configuration
  const [validationConfig, setValidationConfig] = useState<ValidationRulesConfig>({
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  });

  const prevConfigRef = useRef<ValidationRulesConfig>(validationConfig);

  // Modal Toggles
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [fileErrorMsg, setFileErrorMsg] = useState("");

  const [isDraggingOverLanding, setIsDraggingOverLanding] = useState(false);
  const landingDragCounterRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastToggledIdRef = useRef<string | null>(null);
  const [isMouseSelecting, setIsMouseSelecting] = useState(false);

  // Sync active theme class on <html> element
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  // MouseUp listener to terminate drag-selection
  useEffect(() => {
    const handleGlobalMouseUp = (): void => {
      setIsMouseSelecting(false);
    };
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, []);

  // Retrieve active file and active selected item
  const activeFile = files.find((f) => f.id === activeFileId) || null;
  const activeItem = activeFile?.items.find((i) => i.id === selectedItemId) || null;

  // Prepopulated style names for the active ASS file
  const availableStyles = useMemo(() => {
    if (!activeFile) return [];
    const styles = activeFile.items.map((i) => i.style).filter(Boolean);
    return Array.from(new Set(styles));
  }, [activeFile]);

  const isAssFile = activeFile?.name.toLowerCase().endsWith(".ass") || false;

  // Re-run validation across all files when config changes
  useEffect(() => {
    // Only revalidate if at least one rule was turned from false to true (enabled)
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

  // Ingests file files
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

            // Initial status calculation based on rules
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

            setFiles((prev) => {
              const updated = [...prev, newFile];
              return updated;
            });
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

  // Delete loaded file
  const handleDeleteFile = (id: string): void => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    if (activeFileId === id) {
      setActiveFileId(null);
      setSelectedItemId(null);
      setSelectedItemIds([]);
      setAnchorItemId(null);
    }
  };

  // Switch between loaded files
  const handleSwitchFile = (id: string): void => {
    setActiveFileId(id);
    setSelectedItemId(null);
    setSelectedItemIds([]);
    setAnchorItemId(null);
    setStatusSort(null);
  };

  // Row selection handlers for drag-selection and click navigation
  const handleRowMouseDown = (item: SubtitleItem, e: React.MouseEvent): void => {
    if (!activeFile) return;
    if (e.button !== 0) return; // Only Left Click

    const itemsList = activeFile.items;

    if (e.shiftKey && anchorItemId) {
      // Shift Click range selection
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
      // Ctrl/Cmd Click toggle selection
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
      // Normal click: start mouse drag selection
      setIsMouseSelecting(true);
      setSelectedItemId(item.id);
      setSelectedItemIds([item.id]);
      setAnchorItemId(item.id);
    }
  };

  const handleRowMouseEnter = (item: SubtitleItem): void => {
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
  };

  // Toggles row checked status (checkbox action)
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

          // If the toggled row is part of a multi-selection, toggle ALL selected rows
          if (selectedItemIds.includes(id)) {
            const updatedItems = file.items.map((item) => {
              if (selectedItemIds.includes(item.id)) {
                return { ...item, status: targetStatus };
              }
              return item;
            });
            return { ...file, items: updatedItems };
          }

          // Otherwise support standard single or range shift-toggle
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

  // Explicit action Confirm Sign (Yellow -> Red)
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

  // Explicit action Dismiss/Ignore Warning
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

  // Save changes from SubtitleEditor
  const handleSaveEditor = useCallback(
    (updatedItem: SubtitleItem) => {
      if (!activeFileId || !activeItem) return;

      // Determine which field changed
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

  // Fast tag clearance for all items containing tags
  const handleClearAllTags = useCallback(() => {
    if (!activeFileId) return;
    setFiles((prevFiles) =>
      prevFiles.map((file) => {
        if (file.id !== activeFileId) return file;
        return {
          ...file,
          items: file.items.map((item) => {
            const cleaned = stripTags(item.content);
            if (cleaned !== item.content) {
              const updatedItem = { ...item, content: cleaned };
              const freshStatus = calculateStatus(updatedItem, validationConfig);
              return { ...updatedItem, status: freshStatus };
            }
            return item;
          }),
        };
      })
    );
  }, [activeFileId, validationConfig]);

  // Export to VTT (checked lines excluded, normal included)
  const handleExport = useCallback(() => {
    if (!activeFile) return;

    // Check if there are any unresolved suspected lines
    const hasSuspected = activeFile.items.some((item) => item.status === "suspected");
    if (hasSuspected) {
      setWarningOpen(true);
      return;
    }

    // Filter out checked lines (confirmed_sign)
    const exportItems = activeFile.items.filter((item) => item.status === "normal");

    // Format into WebVTT syntax
    let vttText = "WEBVTT\n\n";
    exportItems.forEach((item) => {
      const cleanContent = stripTags(item.content).replace(/\\N/gi, "\n").replace(/\n+$/, "");
      const formatTime = (t: string): string => (t.startsWith("00:") ? t.substring(3) : t);
      vttText += `${formatTime(item.startTime)} --> ${formatTime(item.endTime)}\n`;
      vttText += `${cleanContent}\n\n`;
    });

    const blob = new Blob([vttText], { type: "text/vtt;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;

    // Strip original extension and replace with .vtt
    const baseName = activeFile.name.substring(0, activeFile.name.lastIndexOf("."));
    link.setAttribute("download", `${baseName}_exported.vtt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [activeFile]);

  // Handle Telegram form submission
  const handleSubmitFeedback = async (data: {
    type: string;
    description: string;
    attachDump: boolean;
  }): Promise<boolean> => {
    try {
      let diagnosticDump = "";
      if (data.attachDump) {
        const payload = {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          activeFile: activeFile
            ? {
                name: activeFile.name,
                linesCount: activeFile.items.length,
                errorCount: activeFile.items.filter((i) => i.status === "confirmed_sign").length,
                warningCount: activeFile.items.filter((i) => i.status === "suspected").length,
              }
            : null,
          rulesConfig: validationConfig,
          filesLoaded: files.map((f) => ({ name: f.name, size: f.items.length })),
          timestamp: new Date().toISOString(),
        };
        diagnosticDump = JSON.stringify(payload, null, 2);
      }

      const botToken = import.meta.env.VITE_TELEGRAM_BOT_TOKEN;
      const chatId = import.meta.env.VITE_TELEGRAM_CHAT_ID;

      const messageText = `🔔 *CueSub Feedback Report*\n*Type:* ${data.type.toUpperCase()}\n*Description:* ${data.description}\n\n${
        data.attachDump ? `*Diagnostics Dump:*\n\`\`\`json\n${diagnosticDump}\n\`\`\`` : ""
      }`;

      // 1. Try production-grade proxy endpoint first
      try {
        const response = await fetch("/api/support", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: data.type,
            description: data.description,
            diagnosticDump: data.attachDump ? diagnosticDump : null,
          }),
        });
        if (response.ok) return true;
      } catch (err) {
        console.warn("Proxy endpoint unavailable, falling back to direct API.", err);
      }

      // 2. Fallback to direct client-side Telegram API if variables exist
      if (botToken && chatId) {
        const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: messageText,
            parse_mode: "Markdown",
          }),
        });
        return response.ok;
      }

      console.error("No Telegram Bot credentials configured");
      return false;
    } catch (err) {
      console.error("Error submitting support form:", err);
      return false;
    }
  };

  // Keyboard navigation & hotkeys (ArrowUp/Down, Space, Ctrl+Alt+T, Ctrl+E)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      // 1. Fast Export (Ctrl+E / Cmd+E)
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyE") {
        e.preventDefault();
        handleExport();
        return;
      }

      // 2. Clear Tags (Ctrl+Alt+T / Cmd+Alt+T)
      if ((e.ctrlKey || e.metaKey) && e.altKey && e.code === "KeyT") {
        e.preventDefault();
        handleClearAllTags();
        return;
      }

      // Skip table navigation if the user is typing inside input or textarea
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.tagName === "SELECT"
      ) {
        return;
      }

      if (!activeFile || activeFile.items.length === 0) return;

      const itemsList = activeFile.items;
      const currentIndex = itemsList.findIndex((item) => item.id === selectedItemId);

      // 3. Navigate Up (ArrowUp)
      if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : currentIndex === -1 ? 0 : -1;
        if (prevIndex !== -1) {
          const targetItem = itemsList[prevIndex];
          if (e.shiftKey) {
            const anchor = anchorItemId || selectedItemId || targetItem.id;
            if (!anchorItemId) setAnchorItemId(anchor);

            const start = Math.min(
              itemsList.findIndex((i) => i.id === anchor),
              prevIndex
            );
            const end = Math.max(
              itemsList.findIndex((i) => i.id === anchor),
              prevIndex
            );
            const newSelected = itemsList.slice(start, end + 1).map((i) => i.id);
            setSelectedItemIds(newSelected);
            setSelectedItemId(targetItem.id);
          } else {
            setSelectedItemId(targetItem.id);
            setSelectedItemIds([targetItem.id]);
            setAnchorItemId(targetItem.id);
          }
        }
      }

      // 4. Navigate Down (ArrowDown)
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex =
          currentIndex < itemsList.length - 1 ? currentIndex + 1 : currentIndex === -1 ? 0 : -1;
        if (nextIndex !== -1) {
          const targetItem = itemsList[nextIndex];
          if (e.shiftKey) {
            const anchor = anchorItemId || selectedItemId || targetItem.id;
            if (!anchorItemId) setAnchorItemId(anchor);

            const start = Math.min(
              itemsList.findIndex((i) => i.id === anchor),
              nextIndex
            );
            const end = Math.max(
              itemsList.findIndex((i) => i.id === anchor),
              nextIndex
            );
            const newSelected = itemsList.slice(start, end + 1).map((i) => i.id);
            setSelectedItemIds(newSelected);
            setSelectedItemId(targetItem.id);
          } else {
            setSelectedItemId(targetItem.id);
            setSelectedItemIds([targetItem.id]);
            setAnchorItemId(targetItem.id);
          }
        }
      }

      // 5. Toggle Checkbox (Space)
      if (e.key === " ") {
        e.preventDefault();
        if (selectedItemId) {
          handleToggleStatus(selectedItemId);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    activeFile,
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    handleExport,
    handleClearAllTags,
    handleToggleStatus,
  ]);

  // Drag & drop micro-interactions for the landing/start page
  const handleLandingDragEnter = (e: React.DragEvent): void => {
    e.preventDefault();
    landingDragCounterRef.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDraggingOverLanding(true);
    }
  };

  const handleLandingDragLeave = (e: React.DragEvent): void => {
    e.preventDefault();
    landingDragCounterRef.current--;
    if (landingDragCounterRef.current === 0) {
      setIsDraggingOverLanding(false);
    }
  };

  const handleLandingDragOver = (e: React.DragEvent): void => {
    e.preventDefault();
  };

  const handleLandingDrop = (e: React.DragEvent): void => {
    e.preventDefault();
    landingDragCounterRef.current = 0;
    setIsDraggingOverLanding(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragEnter={files.length === 0 ? handleLandingDragEnter : undefined}
      onDragOver={files.length === 0 ? handleLandingDragOver : undefined}
      onDragLeave={files.length === 0 ? handleLandingDragLeave : undefined}
      onDrop={files.length === 0 ? handleLandingDrop : undefined}
      className="h-screen flex flex-col overflow-hidden bg-background text-on-background font-body-md select-none"
    >
      {/* Top Navbar */}
      <Header
        activeFileName={activeFile ? activeFile.name : null}
        items={activeFile ? activeFile.items : []}
        onExport={handleExport}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((prev) => !prev)}
        activeSort={statusSort}
        onSortChange={(status) => setStatusSort((prev) => (prev === status ? null : status))}
        onLogoClick={() => {
          setFiles([]);
          setActiveFileId(null);
          setSelectedItemId(null);
          setStatusSort(null);
        }}
        isSidebarVisible={sidebarVisible}
        onToggleSidebar={() => setSidebarVisible((prev) => !prev)}
      />

      {files.length === 0 ? (
        /* File Ingestion View */
        <main className="flex-1 w-full pt-12 flex flex-col items-center justify-center px-container-padding">
          <div className="w-full max-w-3xl flex flex-col items-center">
            {fileErrorMsg && (
              <div className="w-full p-4 mb-6 bg-error-container/20 border border-error/40 text-error rounded text-body-sm font-semibold">
                {fileErrorMsg}
              </div>
            )}

            <div
              onClick={() => fileInputRef.current?.click()}
              className={`w-full aspect-[21/9] border-2 border-dashed border-outline-variant bg-surface-container-low rounded-xl flex flex-col items-center justify-center gap-4 transition-all duration-300 cursor-pointer group hover:border-primary/50 relative overflow-hidden ${
                isDraggingOverLanding ? "drag-active" : ""
              }`}
            >
              {/* Subtle grid background */}
              <div
                className="absolute inset-0 opacity-[0.03] pointer-events-none"
                style={{
                  backgroundImage: "radial-gradient(#bec6e0 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              ></div>
              <div className="bg-surface-container-high w-16 h-16 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform text-primary">
                <UploadCloud size={30} />
              </div>
              <div className="text-center z-10">
                <h2 className="font-headline-md text-headline-md text-on-surface mb-1">
                  Drag &amp; Drop Subtitles
                </h2>
                <p className="text-on-surface-variant font-body-sm text-body-sm">
                  Drop your{" "}
                  <span className="font-mono-sm text-mono-sm bg-surface-variant px-1 rounded">
                    .ASS
                  </span>
                  ,{" "}
                  <span className="font-mono-sm text-mono-sm bg-surface-variant px-1 rounded">
                    .SRT
                  </span>
                  , or{" "}
                  <span className="font-mono-sm text-mono-sm bg-surface-variant px-1 rounded">
                    .VTT
                  </span>{" "}
                  files here.
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  <span className="text-outline font-label-caps text-label-caps uppercase tracking-widest text-[10px]">
                    Encoding:
                  </span>
                  <select
                    value={encoding}
                    onChange={(e) => {
                      e.stopPropagation();
                      setEncoding(e.target.value as "utf-8" | "windows-1251");
                    }}
                    className="bg-surface-container border border-outline-variant text-on-surface text-[11px] font-mono-sm px-1.5 py-0.5 rounded cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="utf-8">UTF-8</option>
                    <option value="windows-1251">CP-1251</option>
                  </select>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".ass,.srt,.vtt"
                multiple
                onChange={(e) => e.target.files && handleUploadFiles(e.target.files)}
                className="hidden"
              />
            </div>

            {/* Quick Helper Banner */}
            <div className="w-full mt-8 text-on-surface-variant border-t border-outline-variant/30 pt-4 font-mono-sm text-[11px]">
              <div className="flex gap-6">
                <span className="flex items-center gap-2">
                  <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                    ⇅ Keys
                  </kbd>
                  <span className="text-on-surface-variant">Navigate</span>
                </span>
                <span className="flex items-center gap-2">
                  <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                    Space
                  </kbd>
                  <span className="text-on-surface-variant">Toggle Status</span>
                </span>
                <span className="flex items-center gap-2">
                  <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                    Ctrl+Alt+T
                  </kbd>
                  <span className="text-on-surface-variant">Clear Tags</span>
                </span>
                <span className="flex items-center gap-2">
                  <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                    Ctrl+E
                  </kbd>
                  <span className="text-on-surface-variant">Export</span>
                </span>
              </div>
            </div>
          </div>
        </main>
      ) : (
        /* Workspace Layout */
        <div className="flex-1 flex pt-12 pb-8 overflow-hidden">
          {/* Sidebar */}
          {sidebarVisible && (
            <>
              <Sidebar
                files={files}
                activeFileId={activeFileId}
                onSwitchFile={handleSwitchFile}
                onUploadFiles={handleUploadFiles}
                onDeleteFile={handleDeleteFile}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenSupport={() => setSupportOpen(true)}
                encoding={encoding}
                onEncodingChange={setEncoding}
                width={sidebarWidth}
              />
            </>
          )}

          {/* Main workspace canvas */}
          <ErrorBoundary
            fallback={(error, reset) => (
              <main
                style={{ marginLeft: sidebarVisible ? `${sidebarWidth}px` : "0px" }}
                className="flex-1 flex flex-col justify-center items-center p-8 bg-surface text-on-surface h-full space-y-4"
              >
                <div className="max-w-md text-center space-y-3">
                  <h3 className="text-lg font-semibold text-rose-500">Workspace rendering error</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    The subtitle list could not be displayed due to a file markup error. Please
                    switch to a different file in the sidebar or submit a bug report.
                  </p>
                  <div className="bg-surface-container-lowest p-3 rounded text-[11px] font-mono text-left text-on-surface-variant overflow-auto max-h-32 border border-outline-variant/30">
                    {error.message}
                  </div>
                  <div className="flex gap-3 justify-center pt-2">
                    <button
                      onClick={() => {
                        reset();
                        if (activeFileId) {
                          handleDeleteFile(activeFileId);
                        }
                      }}
                      className="px-4 py-2 bg-[#fee2e2] dark:bg-[#7f1d1d] text-[#991b1b] dark:text-[#fca5a5] text-sm font-medium rounded hover:opacity-90 transition-all active:scale-[0.98]"
                    >
                      Close file
                    </button>
                    <button
                      onClick={() => setSupportOpen(true)}
                      className="px-4 py-2 bg-primary text-on-primary text-sm font-medium rounded hover:opacity-90 transition-all active:scale-[0.98]"
                    >
                      Write to support
                    </button>
                  </div>
                </div>
              </main>
            )}
          >
            <main
              style={{ marginLeft: sidebarVisible ? `${sidebarWidth}px` : "0px" }}
              className="flex-1 flex flex-col overflow-hidden h-full"
            >
              <SubtitleEditor
                item={activeItem}
                onSave={handleSaveEditor}
                onClearTags={handleClearAllTags}
                availableStyles={availableStyles}
                isAssFile={isAssFile}
                hasActiveFile={!!activeFileId}
              />
              {activeFile &&
                (() => {
                  const sortedItems = [...activeFile.items];
                  if (statusSort === "confirmed_sign") {
                    sortedItems.sort((a, b) => {
                      if (a.status === "confirmed_sign" && b.status !== "confirmed_sign") return -1;
                      if (a.status !== "confirmed_sign" && b.status === "confirmed_sign") return 1;
                      return a.index - b.index;
                    });
                  } else if (statusSort === "suspected") {
                    sortedItems.sort((a, b) => {
                      if (a.status === "suspected" && b.status !== "suspected") return -1;
                      if (a.status !== "suspected" && b.status === "suspected") return 1;
                      return a.index - b.index;
                    });
                  }
                  return (
                    <SubtitleTable
                      items={sortedItems}
                      activeId={selectedItemId}
                      selectedIds={selectedItemIds}
                      onRowMouseDown={handleRowMouseDown}
                      onRowMouseEnter={handleRowMouseEnter}
                      onToggleStatus={handleToggleStatus}
                      onConfirmRow={handleConfirmRow}
                      onIgnoreRow={handleIgnoreRow}
                      isAssFile={isAssFile}
                      validationConfig={validationConfig}
                    />
                  );
                })()}
            </main>
          </ErrorBoundary>
        </div>
      )}

      {/* Footer Status Bar */}
      <footer className="fixed bottom-0 left-0 w-full h-8 flex items-center px-container-padding justify-between z-50 bg-surface-container-lowest text-on-surface-variant border-t border-outline-variant select-none">
        <div className="flex items-center gap-6">
          {files.length > 0 && (
            <div className="hidden md:flex items-center gap-6 font-mono text-[11px]">
              <span className="flex items-center gap-2">
                <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                  ⇅ Keys
                </kbd>
                <span className="kbd-shortcut-label">Navigate</span>
              </span>
              <span className="flex items-center gap-2">
                <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                  Space
                </kbd>
                <span className="kbd-shortcut-label">Toggle Status</span>
              </span>
              <span className="flex items-center gap-2">
                <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                  Ctrl+Alt+T
                </kbd>
                <span className="kbd-shortcut-label">Clear Tags</span>
              </span>
              <span className="flex items-center gap-2">
                <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                  Ctrl+E
                </kbd>
                <span className="kbd-shortcut-label">Export</span>
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-4 font-mono-sm text-mono-sm text-[11px]">
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> SYSTEM
            READY
          </span>
        </div>
      </footer>

      {/* Support Feedback Modal */}
      <ContactModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
        onSubmit={handleSubmitFeedback}
      />

      {/* Warning Modal */}
      <WarningModal
        isOpen={warningOpen}
        onClose={() => setWarningOpen(false)}
        message="Please make a decision on all orange rows (under review) before exporting."
      />

      {/* Validation Rules Settings Modal */}
      <RulesSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={validationConfig}
        onChangeConfig={setValidationConfig}
      />
    </div>
  );
};

export default App;
