import { SubtitleFile } from "@types";
import { translations } from "@utils/i18n";
import { DragEvent, FC, useRef, useState } from "react";

import { SidebarFileList } from "./SidebarFileList";
import { SidebarFooter } from "./SidebarFooter";
import { SidebarHeader } from "./SidebarHeader";

export interface SidebarProps {
  files?: SubtitleFile[];
  activeFileId?: string | null;
  onSwitchFile?: (id: string) => void;
  onUploadFiles?: (fileList: FileList) => void;
  onDeleteFile?: (id: string) => void;
  onOpenSettings: () => void;
  onOpenSupport: () => void;
  encoding?: "utf-8" | "windows-1251";
  onEncodingChange?: (enc: "utf-8" | "windows-1251") => void;
  width: number;
  t: (typeof translations)["ru"];
}

export const Sidebar: FC<SidebarProps> = ({
  files = [],
  activeFileId = null,
  onSwitchFile = () => {},
  onUploadFiles = () => {},
  onDeleteFile = () => {},
  onOpenSettings,
  onOpenSupport,
  encoding = "utf-8",
  onEncodingChange = () => {},
  width,
  t,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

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
    <aside
      style={{ width: `${width}px` }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`fixed left-0 top-12 bottom-8 bg-surface-container-low border-r border-outline-variant flex flex-col z-40 select-none transition-all duration-200 ${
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
        onEncodingChange={onEncodingChange}
        t={t}
      />

      <SidebarFooter onOpenSettings={onOpenSettings} onOpenSupport={onOpenSupport} t={t} />
    </aside>
  );
};
