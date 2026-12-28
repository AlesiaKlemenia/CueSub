import { Sidebar } from "@components/Sidebar/Sidebar";
import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { type TranslationSchema } from "@utils/i18n";
import { type FC, memo } from "react";

export interface AppSidebarProps {
  width: number;
  onOpenSettings: () => void;
  onClose?: () => void;
  isDraggingGlobal: boolean;
  t: TranslationSchema;
}

export const AppSidebar: FC<AppSidebarProps> = memo(
  ({ width, onOpenSettings, onClose, isDraggingGlobal, t }) => {
    const { files, activeFileId, encoding } = useSubtitleData();
    const {
      setEncoding,
      handleSwitchFile,
      handleUploadFiles,
      handleDeleteFile,
      handleClearAllFiles,
    } = useSubtitleActions();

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
  }
);

AppSidebar.displayName = "AppSidebar";
