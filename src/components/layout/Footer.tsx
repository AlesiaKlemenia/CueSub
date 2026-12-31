import { type TranslationSchema } from "@utils/i18n";
import { type FC } from "react";

import { KbdShortcutBar } from "@/components/ui/KbdShortcutBar";

interface FooterProps {
  filesLength: number;
  t: TranslationSchema;
}

export const Footer: FC<FooterProps> = ({ filesLength, t }) => {
  return (
    <footer className="fixed bottom-0 left-0 w-full h-8 flex items-center px-container-padding justify-between z-50 bg-surface-container-lowest text-on-surface-variant border-t border-outline-variant select-none">
      <div className="flex items-center gap-6">
        {filesLength > 0 && (
          <div className="hidden md:flex items-center">
            <KbdShortcutBar
              labelClassName="kbd-shortcut-label"
              shortcuts={[
                { shortcut: "⇅ Keys", label: t.navigate },
                { shortcut: "Space", label: t.toggleStatus },
                { shortcut: "Ctrl+Z", label: t.undo },
                { shortcut: "Ctrl+Y", label: t.redo },
                { shortcut: "Ctrl+A", label: t.selectAll },
                { shortcut: "Ctrl+F", label: t.search },
                { shortcut: "Ctrl+Alt+T", label: t.clearTags },
                { shortcut: "Ctrl+E", label: t.fastExport },
              ]}
            />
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
