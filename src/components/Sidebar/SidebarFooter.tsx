import { HelpCircle, Settings } from "lucide-react";
import React from "react";

import { translations } from "../../utils/i18n";

interface SidebarFooterProps {
  onOpenSettings: () => void;
  onOpenSupport: () => void;
  t: (typeof translations)["ru"];
}

export const SidebarFooter: React.FC<SidebarFooterProps> = ({
  onOpenSettings,
  onOpenSupport,
  t,
}) => {
  return (
    <div className="mt-auto border-t border-outline-variant p-2 bg-surface-container-lowest flex gap-1">
      <button
        onClick={onOpenSettings}
        className="flex-1 flex items-center justify-center gap-2 py-2 text-on-surface-variant hover:text-primary transition-colors text-body-sm hover:bg-surface-container-high rounded"
      >
        <Settings size={16} />
        <span className="font-label-caps text-label-caps">{t.settings}</span>
      </button>
      <button
        onClick={onOpenSupport}
        className="flex-1 flex items-center justify-center gap-2 py-2 text-on-surface-variant hover:text-primary transition-colors text-body-sm hover:bg-surface-container-high rounded"
      >
        <HelpCircle size={16} />
        <span className="font-label-caps text-label-caps">{t.support}</span>
      </button>
    </div>
  );
};
