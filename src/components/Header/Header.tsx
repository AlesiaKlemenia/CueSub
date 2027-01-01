import { type StatusSort, type SubtitleItem } from "@types";
import { type Language, type TranslationSchema } from "@utils/i18n";
import { type FC } from "react";

import { HeaderActions } from "./HeaderActions";
import { HeaderBrand } from "./HeaderBrand";
import { HeaderStats } from "./HeaderStats";

export interface HeaderProps {
  activeFileName?: string | null;
  items?: SubtitleItem[];
  filesCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onExport: () => void;
  onExportAss?: () => void;
  onExportCombined?: () => void;
  onExportAll?: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  activeSort?: StatusSort;
  onSortChange?: (status: "confirmed_sign" | "suspected") => void;
  isSidebarVisible: boolean;
  onToggleSidebar: () => void;
  lang: Language;
  onToggleLang: () => void;
  t: TranslationSchema;
}

export const Header: FC<HeaderProps> = ({
  activeFileName,
  items = [],
  filesCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onExport,
  onExportAss,
  onExportCombined,
  onExportAll,
  darkMode,
  onToggleTheme,
  activeSort = null,
  onSortChange = () => {},
  isSidebarVisible,
  onToggleSidebar,
  lang,
  onToggleLang,
  t,
}) => {
  return (
    <header className="bg-surface text-primary border-b border-outline-variant flex justify-between items-center h-12 px-container-padding w-full z-50 fixed top-0 left-0 select-none">
      <div className="flex items-center gap-4">
        <HeaderBrand
          activeFileName={activeFileName}
          isSidebarVisible={isSidebarVisible}
          onToggleSidebar={onToggleSidebar}
          t={t}
        />
        <HeaderStats items={items} activeSort={activeSort} onSortChange={onSortChange} t={t} />
      </div>

      <HeaderActions
        hasItems={items.length > 0}
        filesCount={filesCount}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={onUndo}
        onRedo={onRedo}
        onExport={onExport}
        onExportAss={onExportAss}
        onExportCombined={onExportCombined}
        onExportAll={onExportAll}
        lang={lang}
        onToggleLang={onToggleLang}
        darkMode={darkMode}
        onToggleTheme={onToggleTheme}
        t={t}
      />
    </header>
  );
};
