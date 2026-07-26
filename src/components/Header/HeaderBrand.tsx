import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import React from "react";

import { translations } from "../../utils/i18n";

interface HeaderBrandProps {
  activeFileName: string | null;
  isSidebarVisible: boolean;
  onLogoClick: () => void;
  onToggleSidebar: () => void;
  t: (typeof translations)["ru"];
}

export const HeaderBrand: React.FC<HeaderBrandProps> = ({
  activeFileName,
  isSidebarVisible,
  onLogoClick,
  onToggleSidebar,
  t,
}) => {
  return (
    <>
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
    </>
  );
};
