import React from "react";

import { useSubtitles } from "../../features/subtitles/context";
import { SubtitleItem } from "../../types";
import { Language, translations } from "../../utils/i18n";
import { HeaderActions } from "./HeaderActions";
import { HeaderBrand } from "./HeaderBrand";
import { HeaderStats } from "./HeaderStats";

export interface HeaderProps {
  activeFileName?: string | null;
  items?: SubtitleItem[];
  onExport: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  activeSort?: "confirmed_sign" | "suspected" | null;
  onSortChange?: (status: "confirmed_sign" | "suspected") => void;
  onLogoClick: () => void;
  isSidebarVisible: boolean;
  onToggleSidebar: () => void;
  lang: Language;
  onToggleLang: () => void;
  t: (typeof translations)["ru"];
}

export const Header: React.FC<HeaderProps> = ({
  activeFileName: propActiveFileName,
  items: propItems,
  onExport,
  darkMode,
  onToggleTheme,
  activeSort: propActiveSort,
  onSortChange: propOnSortChange,
  onLogoClick,
  isSidebarVisible,
  onToggleSidebar,
  lang,
  onToggleLang,
  t,
}) => {
  const context = useSubtitles();

  const activeFileName = propActiveFileName ?? context.activeFile?.name ?? null;
  const items = propItems ?? context.activeFile?.items ?? [];
  const activeSort = propActiveSort ?? context.statusSort;
  const onSortChange =
    propOnSortChange ??
    ((status) => context.setStatusSort((prev) => (prev === status ? null : status)));

  return (
    <header className="bg-surface text-primary border-b border-outline-variant flex justify-between items-center h-12 px-container-padding w-full z-50 fixed top-0 left-0 select-none">
      <div className="flex items-center gap-4">
        <HeaderBrand
          activeFileName={activeFileName}
          isSidebarVisible={isSidebarVisible}
          onLogoClick={onLogoClick}
          onToggleSidebar={onToggleSidebar}
          t={t}
        />
        <HeaderStats items={items} activeSort={activeSort} onSortChange={onSortChange} t={t} />
      </div>

      <HeaderActions
        hasItems={items.length > 0}
        onExport={onExport}
        lang={lang}
        onToggleLang={onToggleLang}
        darkMode={darkMode}
        onToggleTheme={onToggleTheme}
        t={t}
      />
    </header>
  );
};
