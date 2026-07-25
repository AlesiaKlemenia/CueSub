import { Download, Globe, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import React from "react";

import { SubtitleItem } from "../types";
import { Language, translations } from "../utils/i18n";

interface HeaderProps {
  activeFileName: string | null;
  items: SubtitleItem[];
  onExport: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  activeSort: "confirmed_sign" | "suspected" | null;
  onSortChange: (status: "confirmed_sign" | "suspected") => void;
  onLogoClick: () => void;
  isSidebarVisible: boolean;
  onToggleSidebar: () => void;
  lang: Language;
  onToggleLang: () => void;
  t: (typeof translations)["ru"];
}

export const Header: React.FC<HeaderProps> = ({
  activeFileName,
  items,
  onExport,
  darkMode,
  onToggleTheme,
  activeSort,
  onSortChange,
  onLogoClick,
  isSidebarVisible,
  onToggleSidebar,
  lang,
  onToggleLang,
  t,
}) => {
  // Compute stats
  const total = items.length;
  const confirmed = items.filter((item) => item.status === "confirmed_sign").length;
  const suspected = items.filter((item) => item.status === "suspected").length;

  return (
    <header className="bg-surface text-primary border-b border-outline-variant flex justify-between items-center h-12 px-container-padding w-full z-50 fixed top-0 left-0 select-none">
      <div className="flex items-center gap-4">
        <button
          onClick={onLogoClick}
          className="font-headline-lg text-headline-lg font-bold tracking-tighter text-primary hover:opacity-85 transition-opacity focus:outline-none"
          title={t.goToUpload}
        >
          CueSub
        </button>
        <div className="h-4 w-px bg-outline-variant"></div>
        {activeFileName && (
          <>
            <button
              onClick={onToggleSidebar}
              className="p-1 hover:bg-surface-container-high rounded text-on-surface-variant transition-colors focus:outline-none"
              title={isSidebarVisible ? t.hideSidebar : t.showSidebar}
            >
              {isSidebarVisible ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
            </button>
            <div className="h-4 w-px bg-outline-variant"></div>
          </>
        )}
        <div className="text-body-md font-body-md text-on-surface truncate max-w-xs md:max-w-md">
          {activeFileName ? activeFileName : t.noFileLoaded}
        </div>

        {total > 0 && (
          <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono-sm pl-2">
            <span className="text-on-surface-variant opacity-60">{t.stats}:</span>
            <span className="bg-surface-container-high px-1.5 py-0.5 rounded text-on-surface">
              {t.total}: {total}
            </span>
            <button
              onClick={() => onSortChange("confirmed_sign")}
              className={`bg-error-container/30 border px-1.5 py-0.5 rounded text-error font-bold transition-all hover:bg-error-container/50 ${
                activeSort === "confirmed_sign"
                  ? "border-error ring-1 ring-error/50"
                  : "border-error/20"
              }`}
              title={t.sortBySigns}
            >
              {t.signs}: {confirmed}
            </button>
            <button
              onClick={() => onSortChange("suspected")}
              className={`bg-on-tertiary-fixed-variant/20 border px-1.5 py-0.5 rounded text-tertiary font-bold transition-all hover:bg-on-tertiary-fixed-variant/40 ${
                activeSort === "suspected"
                  ? "border-tertiary ring-1 ring-tertiary/50"
                  : "border-tertiary/20"
              }`}
              title={t.sortBySuspected}
            >
              {t.suspected}: {suspected}
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {total > 0 && (
          <button
            onClick={onExport}
            className="flex items-center gap-1.5 px-3 py-1 bg-primary text-on-primary font-bold rounded hover:opacity-95 transition-all text-body-sm shadow-sm"
          >
            <span>{t.exportVtt}</span>
            <Download size={14} />
          </button>
        )}

        <button
          onClick={onToggleLang}
          className="flex items-center gap-1.5 px-2 py-1 text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors rounded text-body-sm font-bold border border-outline-variant/40"
          title="Сменить язык / Switch language"
        >
          <Globe size={14} />
          <span>{lang.toUpperCase()}</span>
        </button>

        <button
          onClick={onToggleTheme}
          className="p-2 hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors rounded"
          title={darkMode ? t.switchToLight : t.switchToDark}
        >
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
};
