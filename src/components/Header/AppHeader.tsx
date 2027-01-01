import { Header } from "@components/Header/Header";
import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { type Language, type TranslationSchema } from "@utils/i18n";
import { type FC, memo, useCallback } from "react";

export interface AppHeaderProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  isSidebarVisible: boolean;
  onToggleSidebar: () => void;
  lang: Language;
  onToggleLang: () => void;
  t: TranslationSchema;
  onExport: () => void;
  onExportAss: () => void;
  onExportCombined: () => void;
  onExportAll: () => void;
}

export const AppHeader: FC<AppHeaderProps> = memo(
  ({
    darkMode,
    onToggleTheme,
    isSidebarVisible,
    onToggleSidebar,
    lang,
    onToggleLang,
    t,
    onExport,
    onExportAss,
    onExportCombined,
    onExportAll,
  }) => {
    const { files, activeFile, statusSort, canUndo, canRedo } = useSubtitleData();
    const { setStatusSort, handleUndo, handleRedo } = useSubtitleActions();

    const handleSortChange = useCallback(
      (status: "confirmed_sign" | "suspected") => {
        setStatusSort((prev) => (prev === status ? null : status));
      },
      [setStatusSort]
    );

    return (
      <Header
        activeFileName={activeFile ? activeFile.name : null}
        items={activeFile ? activeFile.items : []}
        filesCount={files.length}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onExport={onExport}
        onExportAss={onExportAss}
        onExportCombined={onExportCombined}
        onExportAll={onExportAll}
        darkMode={darkMode}
        onToggleTheme={onToggleTheme}
        activeSort={statusSort}
        onSortChange={handleSortChange}
        isSidebarVisible={isSidebarVisible}
        onToggleSidebar={onToggleSidebar}
        lang={lang}
        onToggleLang={onToggleLang}
        t={t}
      />
    );
  }
);

AppHeader.displayName = "AppHeader";
