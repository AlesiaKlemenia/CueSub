import { Header } from "@components/Header/Header";
import { useSubtitles } from "@features/subtitles/context/SubtitleContext";
import { useSubtitleExport } from "@features/subtitles/hooks/useSubtitleExport";
import { Language, TranslationSchema } from "@utils/i18n";
import { FC, useCallback } from "react";

export interface AppHeaderProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  isSidebarVisible: boolean;
  onToggleSidebar: () => void;
  lang: Language;
  onToggleLang: () => void;
  t: TranslationSchema;
  exportHook?: ReturnType<typeof useSubtitleExport>;
}

export const AppHeader: FC<AppHeaderProps> = ({
  darkMode,
  onToggleTheme,
  isSidebarVisible,
  onToggleSidebar,
  lang,
  onToggleLang,
  t,
  exportHook,
}) => {
  const { activeFile, statusSort, setStatusSort, setFiles, validationConfig, selectedItemIds } =
    useSubtitles();

  const internalExportHook = useSubtitleExport(
    activeFile,
    setFiles,
    validationConfig,
    selectedItemIds
  );

  const exportActions = exportHook ?? internalExportHook;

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
      onExport={exportActions.handleExport}
      onExportAss={exportActions.handleExportAss}
      onExportCombined={exportActions.handleExportCombined}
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
};
