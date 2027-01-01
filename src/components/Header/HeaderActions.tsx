import { type Language, type TranslationSchema } from "@utils/i18n";
import {
  Archive,
  ChevronDown,
  FileCode,
  FileSpreadsheet,
  Globe,
  Layers,
  Moon,
  Redo2,
  Sun,
  Undo2,
} from "lucide-react";
import { type FC, useEffect, useRef, useState } from "react";

export interface HeaderActionsProps {
  hasItems: boolean;
  filesCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onExport: () => void;
  onExportAss?: (() => void) | undefined;
  onExportCombined?: (() => void) | undefined;
  onExportAll?: (() => void) | undefined;
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  t: TranslationSchema;
}

export const HeaderActions: FC<HeaderActionsProps> = ({
  hasItems,
  filesCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onExport,
  onExportAss,
  onExportCombined,
  onExportAll,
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

  const handleExportAllClick = (): void => {
    setIsExportOpen(false);
    if (onExportAll) {
      onExportAll();
    }
  };

  const handleExportKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    if (!isExportOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setIsExportOpen(true);
      }
      return;
    }

    const menuItems = dropdownRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
    if (!menuItems || menuItems.length === 0) return;

    const itemsArray = Array.from(menuItems);
    const currentIndex = itemsArray.findIndex((item) => item === document.activeElement);

    if (e.key === "Escape") {
      e.preventDefault();
      setIsExportOpen(false);
      const button = dropdownRef.current?.querySelector<HTMLButtonElement>(
        'button[aria-haspopup="menu"]'
      );
      button?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const nextIndex =
        currentIndex === -1 || currentIndex === itemsArray.length - 1 ? 0 : currentIndex + 1;
      itemsArray[nextIndex]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prevIndex = currentIndex <= 0 ? itemsArray.length - 1 : currentIndex - 1;
      itemsArray[prevIndex]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      itemsArray[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      itemsArray[itemsArray.length - 1]?.focus();
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title={t.undoTooltip}
          aria-label={t.undoTooltip}
          className="p-2 hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors rounded disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title={t.redoTooltip}
          aria-label={t.redoTooltip}
          className="p-2 hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors rounded disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
        >
          <Redo2 size={16} />
        </button>
      </div>

      {(hasItems || filesCount > 0) && (
        <div className="relative" ref={dropdownRef} onKeyDown={handleExportKeyDown}>
          <button
            onClick={() => setIsExportOpen((prev) => !prev)}
            aria-expanded={isExportOpen}
            aria-haspopup="menu"
            className="flex items-center gap-1.5 px-3 py-1 bg-primary text-on-primary font-bold rounded hover:opacity-95 transition-all text-body-sm shadow-sm"
          >
            <span>{t.exportMainButton}</span>
            <ChevronDown
              size={14}
              className={`transition-transform ${isExportOpen ? "rotate-180" : ""}`}
            />
          </button>

          {isExportOpen && (
            <div
              role="menu"
              aria-orientation="vertical"
              className="absolute right-0 mt-1 w-64 bg-surface border border-outline-variant/60 rounded shadow-lg z-50 py-1 flex flex-col text-on-surface"
            >
              {hasItems && (
                <>
                  <button
                    role="menuitem"
                    onClick={handleVttClick}
                    className="flex items-center gap-2 px-3 py-2 text-body-sm font-medium hover:bg-surface-container-high focus:bg-surface-container-high focus:outline-none transition-colors text-left"
                  >
                    <FileCode size={14} className="text-primary" />
                    <span>{t.exportVttSubtitles}</span>
                  </button>

                  <button
                    role="menuitem"
                    onClick={handleAssClick}
                    className="flex items-center gap-2 px-3 py-2 text-body-sm font-medium hover:bg-surface-container-high focus:bg-surface-container-high focus:outline-none transition-colors text-left"
                  >
                    <FileSpreadsheet size={14} className="text-primary" />
                    <span>{t.exportAssSigns}</span>
                  </button>

                  <button
                    role="menuitem"
                    onClick={handleCombinedClick}
                    className="flex items-center gap-2 px-3 py-2 text-body-sm font-medium hover:bg-surface-container-high focus:bg-surface-container-high focus:outline-none transition-colors text-left border-t border-outline-variant/30 mt-1 pt-2"
                  >
                    <Layers size={14} className="text-primary" />
                    <span>{t.exportCombined}</span>
                  </button>
                </>
              )}

              {filesCount > 0 && (
                <button
                  role="menuitem"
                  onClick={handleExportAllClick}
                  className={`flex items-center gap-2 px-3 py-2 text-body-sm font-medium hover:bg-surface-container-high focus:bg-surface-container-high focus:outline-none transition-colors text-left ${
                    hasItems ? "border-t border-outline-variant/30 mt-1 pt-2" : ""
                  }`}
                >
                  <Archive size={14} className="text-primary" />
                  <span>{t.exportAllZip}</span>
                </button>
              )}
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
