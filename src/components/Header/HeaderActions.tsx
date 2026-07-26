import { Download, Globe, Moon, Sun } from "lucide-react";
import React from "react";

import { Language, translations } from "../../utils/i18n";

interface HeaderActionsProps {
  hasItems: boolean;
  onExport: () => void;
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  t: (typeof translations)["ru"];
}

export const HeaderActions: React.FC<HeaderActionsProps> = ({
  hasItems,
  onExport,
  lang,
  onToggleLang,
  darkMode,
  onToggleTheme,
  t,
}) => {
  return (
    <div className="flex items-center gap-2">
      {hasItems && (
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
        title={t.langSwitch}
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
  );
};
