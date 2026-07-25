import React from "react";

import { translations } from "../../utils/i18n";

interface SidebarHeaderProps {
  filesCount: number;
  t: (typeof translations)["ru"];
}

export const SidebarHeader: React.FC<SidebarHeaderProps> = ({ filesCount, t }) => {
  return (
    <div className="p-4 border-b border-outline-variant">
      <div className="mb-1">
        <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider">
          {t.projectSession}
        </span>
      </div>
      <p className="font-body-sm text-body-sm text-on-surface-variant opacity-70">
        {filesCount} {t.filesActive}
      </p>
    </div>
  );
};
