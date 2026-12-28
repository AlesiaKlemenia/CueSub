import { type SubtitleFile, type SupportedEncoding } from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { type FC, useEffect } from "react";

import { SidebarFileList } from "./SidebarFileList";
import { SidebarFooter } from "./SidebarFooter";
import { SidebarHeader } from "./SidebarHeader";

export interface SidebarProps {
  files: SubtitleFile[];
  activeFileId: string | null;
  onSwitchFile: (id: string) => void;
  onUploadFiles: (fileList: FileList) => void;
  onDeleteFile: (id: string) => void;
  onClearAllFiles: () => void;
  onOpenSettings: () => void;
  onClose?: (() => void) | undefined;
  isDraggingGlobal: boolean;
  encoding: SupportedEncoding;
  onEncodingChange: (enc: SupportedEncoding) => void;
  width: number;
  t: TranslationSchema;
}

export const Sidebar: FC<SidebarProps> = ({
  files,
  activeFileId,
  onSwitchFile,
  onUploadFiles,
  onDeleteFile,
  onClearAllFiles,
  onOpenSettings,
  onClose,
  isDraggingGlobal,
  encoding,
  onEncodingChange,
  width,
  t,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== "Escape" || !onClose) return;
      // An open modal owns the Escape key; the sidebar must not close underneath it.
      if (document.querySelector('[role="dialog"]')) return;
      onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <>
      {/* Mobile Backdrop overlay (<768px) */}
      <div
        data-testid="sidebar-backdrop"
        onClick={onClose}
        className="fixed inset-0 top-12 bottom-8 bg-black/50 z-40 md:hidden animate-fade-in"
        aria-hidden="true"
      />

      <aside
        style={{ width: `${width}px` }}
        className={`fixed left-0 top-12 bottom-8 bg-surface-container-low border-r border-outline-variant flex flex-col z-50 md:z-30 select-none shadow-xl md:shadow-none transition-all duration-200 animate-slide-in-left ${
          isDraggingGlobal ? "ring-2 ring-primary ring-inset bg-primary/5" : ""
        }`}
      >
        <SidebarHeader filesCount={files.length} t={t} />

        <SidebarFileList
          files={files}
          activeFileId={activeFileId}
          encoding={encoding}
          onSwitchFile={onSwitchFile}
          onUploadFiles={onUploadFiles}
          onDeleteFile={onDeleteFile}
          onClearAllFiles={onClearAllFiles}
          onEncodingChange={onEncodingChange}
          t={t}
        />

        <SidebarFooter onOpenSettings={onOpenSettings} t={t} />
      </aside>
    </>
  );
};
