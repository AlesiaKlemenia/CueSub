import { type TranslationSchema } from "@utils/i18n";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { type FC } from "react";

interface HeaderBrandProps {
  activeFileName?: string | null | undefined;
  isSidebarVisible: boolean;
  onToggleSidebar: () => void;
  t: TranslationSchema;
}

export const HeaderBrand: FC<HeaderBrandProps> = ({
  activeFileName,
  isSidebarVisible,
  onToggleSidebar,
  t,
}) => {
  return (
    <>
      <span className="font-headline-lg text-headline-lg font-bold tracking-tighter text-primary select-none">
        CueSub
      </span>
      <div className="h-4 w-px bg-outline-variant"></div>
      {activeFileName && (
        <>
          <button
            onClick={onToggleSidebar}
            className="p-1 hover:bg-surface-container-high rounded text-on-surface-variant transition-colors focus:outline-none"
            title={isSidebarVisible ? t.hideSidebar : t.showSidebar}
            aria-label={isSidebarVisible ? t.hideSidebar : t.showSidebar}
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
