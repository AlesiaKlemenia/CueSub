import { ConfirmModal } from "@components/ConfirmModal";
import { type SubtitleFile, type SupportedEncoding } from "@types";
import { isSupportedEncoding } from "@utils/encoding";
import { type TranslationSchema } from "@utils/i18n";
import { FileText, Plus, Trash2 } from "lucide-react";
import { type ChangeEvent, type FC, useMemo, useRef, useState } from "react";

interface SidebarFileListProps {
  files: SubtitleFile[];
  activeFileId: string | null;
  encoding: SupportedEncoding;
  onSwitchFile: (id: string) => void;
  onUploadFiles: (fileList: FileList) => void;
  onDeleteFile: (id: string) => void;
  onClearAllFiles: () => void;
  onEncodingChange: (enc: SupportedEncoding) => void;
  t: TranslationSchema;
}

export const SidebarFileList: FC<SidebarFileListProps> = ({
  files,
  activeFileId,
  encoding,
  onSwitchFile,
  onUploadFiles,
  onDeleteFile,
  onClearAllFiles,
  onEncodingChange,
  t,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteFileTargetId, setDeleteFileTargetId] = useState<string | null>(null);
  const [isClearAllConfirmOpen, setIsClearAllConfirmOpen] = useState(false);

  const sortedFiles = useMemo(
    () =>
      [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" })),
    [files]
  );

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>): void => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
      e.target.value = "";
    }
  };

  return (
    <>
      <div className="p-3 border-b border-outline-variant flex flex-col gap-2">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center justify-between px-3 py-2 bg-primary text-on-primary font-bold rounded hover:opacity-90 transition-all text-body-sm"
        >
          <span className="font-label-caps text-label-caps uppercase tracking-wider">
            {t.newFile}
          </span>
          <Plus size={16} />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".ass,.srt,.vtt"
          multiple
          className="hidden"
        />

        <div className="flex items-center justify-between text-body-sm px-1 mt-1">
          <span className="text-on-surface-variant text-[11px] font-label-caps">{t.encoding}</span>
          <select
            value={encoding}
            onChange={(e) => {
              if (isSupportedEncoding(e.target.value)) {
                onEncodingChange(e.target.value);
              }
            }}
            className="bg-surface-container-lowest border border-outline-variant text-on-surface text-[12px] font-mono-sm px-1.5 py-0.5 rounded focus:ring-0 focus:outline-none cursor-pointer"
          >
            <option value="utf-8">UTF-8</option>
            <option value="windows-1251">CP-1251</option>
          </select>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {sortedFiles.length === 0 ? (
          <div className="px-4 py-8 text-center text-on-surface-variant opacity-50 font-body-sm">
            {t.noFilesImported}
          </div>
        ) : (
          <div className="px-2 space-y-1">
            {sortedFiles.map((file) => {
              const isActive = file.id === activeFileId;
              return (
                <div
                  key={file.id}
                  className={`group flex items-center justify-between rounded px-3 py-2 transition-all ${
                    isActive
                      ? "bg-surface-variant text-primary font-bold border-l-2 border-primary translate-x-1"
                      : "text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSwitchFile(file.id)}
                    aria-current={isActive ? "true" : undefined}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <FileText
                      size={16}
                      className={`flex-shrink-0 ${isActive ? "text-primary" : "text-outline"}`}
                    />
                    <span className="font-label-caps text-label-caps truncate text-left">
                      {file.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteFileTargetId(file.id);
                    }}
                    className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 p-1 text-on-surface-variant hover:text-error transition-all rounded hover:bg-surface-container-lowest"
                    title={t.removeFile}
                    aria-label={t.removeFile}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </nav>

      {files.length > 0 && (
        <div className="px-3 py-2 border-t border-outline-variant">
          <button
            onClick={() => setIsClearAllConfirmOpen(true)}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-primary text-on-primary font-bold rounded hover:opacity-90 transition-all text-body-sm font-label-caps text-label-caps"
          >
            <Trash2 size={14} />
            <span>{t.clearAllFiles}</span>
          </button>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteFileTargetId)}
        onClose={() => setDeleteFileTargetId(null)}
        onConfirm={() => {
          if (deleteFileTargetId) {
            onDeleteFile(deleteFileTargetId);
          }
        }}
        title={t.confirmDeleteTitle ?? t.removeFile}
        message={t.confirmDeleteFile}
        confirmText={t.delete}
        cancelText={t.cancel}
        closeLabel={t.close}
        isDestructive={true}
        t={t}
      />

      <ConfirmModal
        isOpen={isClearAllConfirmOpen}
        onClose={() => setIsClearAllConfirmOpen(false)}
        onConfirm={() => onClearAllFiles()}
        title={t.clearAllFiles}
        message={t.confirmClearAll}
        confirmText={t.clearAllFiles}
        cancelText={t.cancel}
        closeLabel={t.close}
        isDestructive={true}
        t={t}
      />
    </>
  );
};
