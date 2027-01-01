import { AppHeader } from "@components/Header/AppHeader";
import { AppModals } from "@components/layout/AppModals";
import { AppWorkspace } from "@components/layout/AppWorkspace";
import { Footer } from "@components/layout/Footer";
import { LandingView } from "@components/layout/LandingView";
import { AppSidebar } from "@components/Sidebar/AppSidebar";
import { SIDEBAR_WIDTH } from "@constants";
import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { useSubtitleExport } from "@features/subtitles/hooks/useSubtitleExport";
import { useEmptyWorkspaceUndoRedoHotkeys } from "@features/subtitles/hooks/useSubtitleHotkeys";
import { useAppLayoutState } from "@hooks/useAppLayoutState";
import { useGlobalDragDrop } from "@hooks/useGlobalDragDrop";
import { UploadCloud } from "lucide-react";
import { type FC, useCallback } from "react";

export const MainAppContent: FC = () => {
  const { files, activeFile } = useSubtitleData();
  const { handleUploadFiles, confirmExportConversion, handleUndo, handleRedo } =
    useSubtitleActions();

  const layout = useAppLayoutState();
  const {
    lang,
    darkMode,
    sidebarVisible,
    t,
    setSidebarVisible,
    handleToggleLang,
    handleToggleTheme,
  } = layout;

  const exportHook = useSubtitleExport(files, activeFile, confirmExportConversion);
  const isBatchExport = exportHook.pendingExportAction?.startsWith("all_") ?? false;
  const warningMessage = isBatchExport
    ? t.warningDescAll
        .replace("{files}", String(exportHook.suspectedSummary.filesCount))
        .replace("{lines}", String(exportHook.suspectedSummary.linesCount))
    : t.warningDesc;

  useEmptyWorkspaceUndoRedoHotkeys(handleUndo, handleRedo, files.length === 0);

  const { isDraggingGlobal, handleDragEnter, handleDragOver, handleDragLeave, handleDrop } =
    useGlobalDragDrop(handleUploadFiles);

  const handleToggleSidebar = useCallback(() => {
    setSidebarVisible((prev) => !prev);
  }, [setSidebarVisible]);

  const handleCloseSidebar = useCallback(() => {
    setSidebarVisible(false);
  }, [setSidebarVisible]);

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="h-screen flex flex-col overflow-hidden bg-background text-on-background font-body-md relative"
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

      <AppHeader
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        isSidebarVisible={sidebarVisible}
        onToggleSidebar={handleToggleSidebar}
        lang={lang}
        onToggleLang={handleToggleLang}
        t={t}
        onExport={exportHook.handleExport}
        onExportAss={exportHook.handleExportAss}
        onExportCombined={exportHook.handleExportCombined}
        onExportAll={exportHook.handleOpenExportAll}
      />

      {files.length === 0 ? (
        <LandingView t={t} />
      ) : (
        <div className="flex-1 flex pt-12 pb-8 overflow-hidden">
          {sidebarVisible && (
            <AppSidebar
              width={SIDEBAR_WIDTH}
              onClose={handleCloseSidebar}
              isDraggingGlobal={isDraggingGlobal}
              t={t}
            />
          )}

          <AppWorkspace
            sidebarVisible={sidebarVisible}
            t={t}
            handleExport={exportHook.handleExport}
          />
        </div>
      )}

      <Footer filesLength={files.length} t={t} />

      <AppModals
        warningOpen={exportHook.warningOpen}
        warningMessage={warningMessage}
        t={t}
        onCloseWarning={exportHook.handleCancelExport}
        onConfirmWarning={exportHook.handleConfirmExport}
        compositionOpen={exportHook.compositionOpen}
        onCloseComposition={exportHook.handleCancelComposition}
        onSelectComposition={exportHook.handleSelectComposition}
        nothingToExportOpen={exportHook.nothingToExportOpen}
        onCloseNothingToExport={exportHook.handleCloseNothingToExport}
      />
    </div>
  );
};
