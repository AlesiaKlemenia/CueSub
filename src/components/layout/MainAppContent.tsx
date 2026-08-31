import { ErrorBoundary } from "@components/ErrorBoundary";
import { Header } from "@components/Header";
import { Footer } from "@components/layout/Footer";
import { LandingView } from "@components/layout/LandingView";
import { Sidebar } from "@components/Sidebar";
import { SubtitleEditor } from "@components/SubtitleEditor";
import { SIDEBAR_WIDTH } from "@constants";
import { SubtitleTableContainer } from "@features/subtitles/components/SubtitleTableContainer";
import { useSubtitles } from "@features/subtitles/context/SubtitleContext";
import { useSubtitleExport } from "@features/subtitles/hooks/useSubtitleExport";
import { useAppLayoutState } from "@hooks/useAppLayoutState";
import { useGlobalDragDrop } from "@hooks/useGlobalDragDrop";
import { UploadCloud } from "lucide-react";
import { FC } from "react";

import { AppModals } from "./AppModals";

export const MainAppContent: FC = () => {
  const subtitles = useSubtitles();

  const {
    files,
    setFiles,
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
    availableActors,
    availableEffects,
    isAssFile,
    setEncoding,
    setValidationConfig,
    setStatusSort,
    handleUploadFiles,
    handleDeleteFile,
    handleSwitchFile,
    handleClearAllFiles,
    handleRowMouseDown,
    handleRowMouseEnter,
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
    handleSaveEditor,
    setSelectedItemId,
    setSelectedItemIds,
  } = subtitles;

  const layout = useAppLayoutState();
  const {
    lang,
    darkMode,
    sidebarVisible,
    settingsOpen,
    t,
    setSidebarVisible,
    setSettingsOpen,
    handleToggleLang,
    handleToggleTheme,
  } = layout;

  const {
    warningOpen,
    handleClearAllTags,
    handleExport,
    handleExportAss,
    handleExportCombined,
    handleConfirmExport,
    handleCancelExport,
  } = useSubtitleExport(activeFile, setFiles, validationConfig, selectedItemIds);

  const { isDraggingGlobal, handleDragEnter, handleDragOver, handleDragLeave, handleDrop } =
    useGlobalDragDrop(handleUploadFiles);

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="h-screen flex flex-col overflow-hidden bg-background text-on-background font-body-md select-none relative"
    >
      {isDraggingGlobal && (
        <div className="absolute inset-0 z-50 bg-background/80 backdrop-blur-sm border-4 border-dashed border-primary flex flex-col items-center justify-center gap-4 text-primary pointer-events-none transition-all">
          <div className="bg-primary-container/30 p-6 rounded-full animate-bounce">
            <UploadCloud size={48} className="text-primary" />
          </div>
          <h2 className="text-2xl font-bold">{t.dragDropTitle}</h2>
          <p className="text-on-surface-variant font-medium">{t.dragDropSub}</p>
        </div>
      )}
      <Header
        activeFileName={activeFile ? activeFile.name : null}
        items={activeFile ? activeFile.items : []}
        onExport={handleExport}
        onExportAss={handleExportAss}
        onExportCombined={handleExportCombined}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        activeSort={statusSort}
        onSortChange={(status) => setStatusSort((prev) => (prev === status ? null : status))}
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
              onClearAllFiles={handleClearAllFiles}
              onOpenSettings={() => setSettingsOpen(true)}
              onClose={() => setSidebarVisible(false)}
              encoding={encoding}
              onEncodingChange={setEncoding}
              width={SIDEBAR_WIDTH}
              t={t}
            />
          )}

          <ErrorBoundary
            fallback={(error, reset) => (
              <main
                style={
                  {
                    "--sidebar-offset": sidebarVisible ? `${SIDEBAR_WIDTH}px` : "0px",
                  } as React.CSSProperties
                }
                className="flex-1 flex flex-col justify-center items-center p-8 bg-surface text-on-surface h-full space-y-4 ml-0 md:ml-[var(--sidebar-offset)] transition-[margin] duration-200"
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
                    <a
                      href="https://t.me/alesiaklemenia"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-primary text-on-primary text-sm font-medium rounded hover:opacity-90 transition-all active:scale-[0.98] inline-flex items-center"
                    >
                      {t.writeSupport}
                    </a>
                  </div>
                </div>
              </main>
            )}
          >
            <main
              style={
                {
                  "--sidebar-offset": sidebarVisible ? `${SIDEBAR_WIDTH}px` : "0px",
                } as React.CSSProperties
              }
              className="flex-1 flex flex-col overflow-hidden h-full ml-0 md:ml-[var(--sidebar-offset)] transition-[margin] duration-200"
            >
              <SubtitleEditor
                item={activeItem}
                onSave={handleSaveEditor}
                onClearTags={handleClearAllTags}
                availableStyles={availableStyles}
                availableActors={availableActors}
                availableEffects={availableEffects}
                isAssFile={isAssFile}
                hasActiveFile={!!activeFileId}
                t={t}
              />

              <SubtitleTableContainer
                activeFile={activeFile}
                statusSort={statusSort}
                onClearStatusSort={() => setStatusSort(null)}
                selectedItemId={selectedItemId}
                selectedItemIds={selectedItemIds}
                anchorItemId={anchorItemId}
                handleExport={handleExport}
                handleClearAllTags={handleClearAllTags}
                setSelectedItemId={setSelectedItemId}
                setSelectedItemIds={setSelectedItemIds}
                isAssFile={isAssFile}
                validationConfig={validationConfig}
                t={t}
                onRowMouseDown={handleRowMouseDown}
                onRowMouseEnter={handleRowMouseEnter}
                onToggleStatus={handleToggleStatus}
                onConfirmRow={handleConfirmRow}
                onIgnoreRow={handleIgnoreRow}
              />
            </main>
          </ErrorBoundary>
        </div>
      )}

      <Footer filesLength={files.length} t={t} />

      <AppModals
        warningOpen={warningOpen}
        settingsOpen={settingsOpen}
        validationConfig={validationConfig}
        t={t}
        onCloseWarning={handleCancelExport}
        onConfirmWarning={handleConfirmExport}
        onCloseSettings={() => setSettingsOpen(false)}
        onChangeConfig={setValidationConfig}
      />
    </div>
  );
};
