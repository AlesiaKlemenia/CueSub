import { ErrorBoundary } from "@components/ErrorBoundary";
import { SubtitleEditor } from "@components/SubtitleEditor";
import { SIDEBAR_WIDTH } from "@constants";
import { SubtitleTableContainer } from "@features/subtitles/components/SubtitleTableContainer";
import { useSubtitles } from "@features/subtitles/context/SubtitleContext";
import { TranslationSchema } from "@utils/i18n";
import { FC, useCallback } from "react";

export interface AppWorkspaceProps {
  sidebarVisible: boolean;
  t: TranslationSchema;
  handleExport: () => void;
}

export const AppWorkspace: FC<AppWorkspaceProps> = ({ sidebarVisible, t, handleExport }) => {
  const {
    activeFile,
    activeFileId,
    activeItem,
    selectedItemId,
    selectedItemIds,
    anchorItemId,
    isAssFile,
    validationConfig,
    statusSort,
    availableStyles,
    availableActors,
    availableEffects,
    setStatusSort,
    setSelectedItemId,
    setSelectedItemIds,
    setAnchorItemId,
    handleSaveEditor,
    handleClearTags,
    handleDeleteFile,
    handleRowMouseDown,
    handleRowMouseEnter,
    handleToggleStatus,
    handleConfirmRow,
    handleIgnoreRow,
  } = useSubtitles();

  const handleClearStatusSort = useCallback(() => {
    setStatusSort(null);
  }, [setStatusSort]);

  return (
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
          onClearTags={handleClearTags}
          availableStyles={availableStyles}
          availableActors={availableActors}
          availableEffects={availableEffects}
          isAssFile={isAssFile}
          hasSelectedItems={selectedItemIds.length > 0}
          t={t}
        />

        <SubtitleTableContainer
          activeFile={activeFile}
          statusSort={statusSort}
          onClearStatusSort={handleClearStatusSort}
          selectedItemId={selectedItemId}
          selectedItemIds={selectedItemIds}
          anchorItemId={anchorItemId}
          handleExport={handleExport}
          handleClearAllTags={handleClearTags}
          setSelectedItemId={setSelectedItemId}
          setSelectedItemIds={setSelectedItemIds}
          setAnchorItemId={setAnchorItemId}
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
  );
};
