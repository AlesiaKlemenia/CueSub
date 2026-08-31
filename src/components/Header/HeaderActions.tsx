import { Language, translations } from "@utils/i18n";
import { ChevronDown, FileCode, FileSpreadsheet, Globe, Layers, Moon, Sun } from "lucide-react";
import { FC, useEffect, useRef, useState } from "react";

export interface HeaderActionsProps {
  hasItems: boolean;
  onExport: () => void;
  onExportAss?: () => void;
  onExportCombined?: () => void;
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  t: (typeof translations)["ru"];
}

export const HeaderActions: FC<HeaderActionsProps> = ({
  hasItems,
  onExport,
  onExportAss,
  onExportCombined,
  lang,
  onToggleLang,
  darkMode,
  onToggleTheme,
  t,
}) => {
  const [isExportOpen, setIsExportOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsExportOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleVttClick = (): void => {
    setIsExportOpen(false);
    onExport();
  };

  const handleAssClick = (): void => {
    setIsExportOpen(false);
    if (onExportAss) {
      onExportAss();
    }
  };

  const handleCombinedClick = (): void => {
    setIsExportOpen(false);
    if (onExportCombined) {
      onExportCombined();
    }
  };

  return (
    <div className="flex items-center gap-2">
      {hasItems && (
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsExportOpen((prev) => !prev)}
            aria-expanded={isExportOpen}
            className="flex items-center gap-1.5 px-3 py-1 bg-primary text-on-primary font-bold rounded hover:opacity-95 transition-all text-body-sm shadow-sm"
          >
            <span>{t.exportMainButton ?? "Export / Экспортировать"}</span>
            <ChevronDown
              size={14}
              className={`transition-transform ${isExportOpen ? "rotate-180" : ""}`}
            />
          </button>

          {isExportOpen && (
            <div className="absolute right-0 mt-1 w-64 bg-surface border border-outline-variant/60 rounded shadow-lg z-50 py-1 flex flex-col text-on-surface">
              <button
                onClick={handleVttClick}
                className="flex items-center gap-2 px-3 py-2 text-body-sm font-medium hover:bg-surface-container-high transition-colors text-left"
              >
                <FileCode size={14} className="text-primary" />
                <span>{t.exportVttSubtitles ?? "Экспортировать субтитры в VTT"}</span>
              </button>

              <button
                onClick={handleAssClick}
                className="flex items-center gap-2 px-3 py-2 text-body-sm font-medium hover:bg-surface-container-high transition-colors text-left"
              >
                <FileSpreadsheet size={14} className="text-primary" />
                <span>{t.exportAssSigns ?? "Экспортировать надписи в ASS"}</span>
              </button>

              <button
                onClick={handleCombinedClick}
                className="flex items-center gap-2 px-3 py-2 text-body-sm font-medium hover:bg-surface-container-high transition-colors text-left border-t border-outline-variant/30 mt-1 pt-2"
              >
                <Layers size={14} className="text-primary" />
                <span>{t.exportCombined ?? "Комбинированный экспорт"}</span>
              </button>
            </div>
          )}
        </div>
      )}

      <button
        onClick={onToggleLang}
        className="flex items-center gap-1.5 px-2 py-1 text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors rounded text-body-sm font-bold border border-outline-variant/40"
        title={t.langSwitch}
        aria-label={t.langSwitch}
      >
        <Globe size={14} />
        <span>{lang.toUpperCase()}</span>
      </button>

      <button
        onClick={onToggleTheme}
        className="p-2 hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors rounded"
        title={darkMode ? t.switchToLight : t.switchToDark}
        aria-label={darkMode ? t.switchToLight : t.switchToDark}
      >
        {darkMode ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </div>
  );
};
