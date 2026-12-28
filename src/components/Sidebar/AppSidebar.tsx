import { Sidebar } from "@components/Sidebar/Sidebar";
import { useSubtitles } from "@features/subtitles/context/SubtitleContext";
import { TranslationSchema } from "@utils/i18n";
import { FC } from "react";

export interface AppSidebarProps {
  width: number;
  onOpenSettings: () => void;
  onClose?: () => void;
  isDraggingGlobal: boolean;
  t: TranslationSchema;
}

export const AppSidebar: FC<AppSidebarProps> = ({
  width,
  onOpenSettings,
  onClose,
  isDraggingGlobal,
  t,
}) => {
  const {
    files,
    activeFileId,
    encoding,
    setEncoding,
    handleSwitchFile,
    handleUploadFiles,
    handleDeleteFile,
    handleClearAllFiles,
  } = useSubtitles();

  return (
    <Sidebar
      files={files}
      activeFileId={activeFileId}
      onSwitchFile={handleSwitchFile}
      onUploadFiles={handleUploadFiles}
      onDeleteFile={handleDeleteFile}
      onClearAllFiles={handleClearAllFiles}
      onOpenSettings={onOpenSettings}
      onClose={onClose}
      isDraggingGlobal={isDraggingGlobal}
      encoding={encoding}
      onEncodingChange={setEncoding}
      width={width}
      t={t}
    />
  );
};
