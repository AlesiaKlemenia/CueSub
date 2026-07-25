import React from "react";

import { translations } from "../../utils/i18n";

interface FooterProps {
  filesLength: number;
  t: typeof translations.ru;
}

export const Footer: React.FC<FooterProps> = ({ filesLength, t }) => {
  return (
    <footer className="fixed bottom-0 left-0 w-full h-8 flex items-center px-container-padding justify-between z-50 bg-surface-container-lowest text-on-surface-variant border-t border-outline-variant select-none">
      <div className="flex items-center gap-6">
        {filesLength > 0 && (
          <div className="hidden md:flex items-center gap-6 font-mono text-[11px]">
            <span className="flex items-center gap-2">
              <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                ⇅ Keys
              </kbd>
              <span className="kbd-shortcut-label">{t.navigate}</span>
            </span>
            <span className="flex items-center gap-2">
              <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                Space
              </kbd>
              <span className="kbd-shortcut-label">{t.toggleStatus}</span>
            </span>
            <span className="flex items-center gap-2">
              <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                Ctrl+Alt+T
              </kbd>
              <span className="kbd-shortcut-label">{t.clearTags}</span>
            </span>
            <span className="flex items-center gap-2">
              <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                Ctrl+E
              </kbd>
              <span className="kbd-shortcut-label">{t.fastExport}</span>
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-4 font-mono-sm text-mono-sm text-[11px]">
        <span className="flex items-center gap-1 text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>{" "}
          {t.systemReady}
        </span>
      </div>
    </footer>
  );
};
