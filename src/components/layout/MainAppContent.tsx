import { ContactModal } from "@components/ContactModal";
import { ErrorBoundary } from "@components/ErrorBoundary";
import { Header } from "@components/Header";
import { Footer } from "@components/layout/Footer";
import { LandingView } from "@components/layout/LandingView";
import { RulesSettingsModal } from "@components/RulesSettingsModal";
import { Sidebar } from "@components/Sidebar";
import { SubtitleEditor } from "@components/SubtitleEditor";
import { SubtitleTable } from "@components/SubtitleTable";
import { WarningModal } from "@components/WarningModal";
import { useSubtitles } from "@features/subtitles/context/SubtitleContext";
import { detectSystemLanguage, Language, translations } from "@utils/i18n";
import { stripTags } from "@utils/validation";
import React, { useCallback, useEffect, useState } from "react";

export const MainAppContent: React.FC = () => {
  const [lang, setLang] = useState<Language>(() => detectSystemLanguage());
  const [darkMode, setDarkMode] = useState(true);
  const [warningOpen, setWarningOpen] = useState(false);
  const sidebarWidth = 280;
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const t = translations[lang];

  const {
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
    setEncoding,
    setValidationConfig,
    setStatusSort,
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
  } = useSubtitles();

  const handleToggleLang = (): void => {
    const nextLang = lang === "ru" ? "en" : "ru";
    setLang(nextLang);
    try {
      localStorage.setItem("cuesub_lang", nextLang);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  const handleClearAllTags = useCallback(() => {
    if (!activeFile) return;
    activeFile.items.forEach((item) => {
      const cleaned = stripTags(item.content);
      if (cleaned !== item.content) {
        handleSaveEditor({ ...item, content: cleaned });
      }
    });
  }, [activeFile, handleSaveEditor]);

  const handleExport = useCallback(() => {
    if (!activeFile) return;

    const hasSuspected = activeFile.items.some((item) => item.status === "suspected");
    if (hasSuspected) {
      setWarningOpen(true);
      return;
    }

    const exportItems = activeFile.items.filter((item) => item.status === "normal");

    let vttText = "WEBVTT\n\n";
    exportItems.forEach((item) => {
      const cleanContent = stripTags(item.content).replace(/\\N/gi, "\n").replace(/\n+$/, "");
      const formatTime = (timeStr: string): string =>
        timeStr.startsWith("00:") ? timeStr.substring(3) : timeStr;
      vttText += `${formatTime(item.startTime)} --> ${formatTime(item.endTime)}\n`;
      vttText += `${cleanContent}\n\n`;
    });

    const blob = new Blob([vttText], { type: "text/vtt;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;

    const baseName = activeFile.name.substring(0, activeFile.name.lastIndexOf("."));
    link.setAttribute("download", `${baseName}_exported.vtt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [activeFile]);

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyE") {
        e.preventDefault();
        handleExport();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.altKey && e.code === "KeyT") {
        e.preventDefault();
        handleClearAllTags();
        return;
      }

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

      if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : currentIndex === -1 ? 0 : -1;
        if (prevIndex !== -1) {
          const targetItem = itemsList[prevIndex];
          if (e.shiftKey) {
            const anchor = anchorItemId || selectedItemId || targetItem.id;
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
          }
        }
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex =
          currentIndex < itemsList.length - 1 ? currentIndex + 1 : currentIndex === -1 ? 0 : -1;
        if (nextIndex !== -1) {
          const targetItem = itemsList[nextIndex];
          if (e.shiftKey) {
            const anchor = anchorItemId || selectedItemId || targetItem.id;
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
          }
        }
      }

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
    anchorItemId,
    handleExport,
    handleClearAllTags,
    handleToggleStatus,
    setSelectedItemId,
    setSelectedItemIds,
  ]);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background text-on-background font-body-md select-none">
      <Header
        activeFileName={activeFile ? activeFile.name : null}
        items={activeFile ? activeFile.items : []}
        onExport={handleExport}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((prev) => !prev)}
        activeSort={statusSort}
        onSortChange={(status) => setStatusSort((prev) => (prev === status ? null : status))}
        onLogoClick={() => {
          handleDeleteFile(activeFileId || "");
        }}
        isSidebarVisible={sidebarVisible}
        onToggleSidebar={() => setSidebarVisible((prev) => !prev)}
        lang={lang}
        onToggleLang={handleToggleLang}
        t={t}
      />

      {files.length === 0 ? (
        <LandingView t={t} />
      ) : (
        <div className="flex-1 flex pt-12 pb-8 overflow-hidden">
          {sidebarVisible && (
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
              t={t}
            />
          )}

          <ErrorBoundary
            fallback={(error, reset) => (
              <main
                style={{ marginLeft: sidebarVisible ? `${sidebarWidth}px` : "0px" }}
                className="flex-1 flex flex-col justify-center items-center p-8 bg-surface text-on-surface h-full space-y-4"
              >
                <div className="max-w-md text-center space-y-3">
                  <h3 className="text-lg font-semibold text-rose-500">{t.workspaceErrorTitle}</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {t.workspaceErrorDesc}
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
                      {t.closeFile}
                    </button>
                    <button
                      onClick={() => setSupportOpen(true)}
                      className="px-4 py-2 bg-primary text-on-primary text-sm font-medium rounded hover:opacity-90 transition-all active:scale-[0.98]"
                    >
                      {t.writeSupport}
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
                t={t}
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
                      t={t}
                    />
                  );
                })()}
            </main>
          </ErrorBoundary>
        </div>
      )}

      <Footer filesLength={files.length} t={t} />

      <ContactModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
        onSubmit={handleSubmitFeedback}
        t={t}
      />

      <WarningModal
        isOpen={warningOpen}
        onClose={() => setWarningOpen(false)}
        message={t.warningDesc}
      />

      <RulesSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={validationConfig}
        onChangeConfig={setValidationConfig}
        t={t}
      />
    </div>
  );
};
