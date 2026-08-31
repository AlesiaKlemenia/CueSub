import { SubtitleFile, SupportedEncoding } from "@types";
import { translations } from "@utils/i18n";
import { DragEvent, FC, useEffect, useRef, useState } from "react";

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
  onClose?: () => void;
  encoding: SupportedEncoding;
  onEncodingChange: (enc: SupportedEncoding) => void;
  width: number;
  t: (typeof translations)["ru"];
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
  encoding,
  onEncodingChange,
  width,
  t,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && onClose) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleDragEnter = (e: DragEvent): void => {
    e.preventDefault();
    dragCounter.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (e: DragEvent): void => {
    e.preventDefault();
  };

  const handleDragLeave = (e: DragEvent): void => {
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent): void => {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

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
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`fixed left-0 top-12 bottom-8 bg-surface-container-low border-r border-outline-variant flex flex-col z-50 md:z-30 select-none shadow-xl md:shadow-none transition-all duration-200 animate-slide-in-left ${
          isDragging ? "ring-2 ring-primary ring-inset bg-primary/5" : ""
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
