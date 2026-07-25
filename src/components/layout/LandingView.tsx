import { UploadCloud } from "lucide-react";
import React, { useRef, useState } from "react";

import { useSubtitles } from "../../features/subtitles/context/SubtitleContext";
import { translations } from "../../utils/i18n";

interface LandingViewProps {
  t: typeof translations.ru;
}

export const LandingView: React.FC<LandingViewProps> = ({ t }) => {
  const { encoding, setEncoding, handleUploadFiles, fileErrorMsg } = useSubtitles();
  const [isDraggingOverLanding, setIsDraggingOverLanding] = useState(false);
  const landingDragCounterRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLandingDragEnter = (e: React.DragEvent): void => {
    e.preventDefault();
    landingDragCounterRef.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDraggingOverLanding(true);
    }
  };

  const handleLandingDragLeave = (e: React.DragEvent): void => {
    e.preventDefault();
    landingDragCounterRef.current--;
    if (landingDragCounterRef.current === 0) {
      setIsDraggingOverLanding(false);
    }
  };

  const handleLandingDragOver = (e: React.DragEvent): void => {
    e.preventDefault();
  };

  const handleLandingDrop = (e: React.DragEvent): void => {
    e.preventDefault();
    landingDragCounterRef.current = 0;
    setIsDraggingOverLanding(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <main
      onDragEnter={handleLandingDragEnter}
      onDragOver={handleLandingDragOver}
      onDragLeave={handleLandingDragLeave}
      onDrop={handleLandingDrop}
      className="flex-1 w-full pt-12 flex flex-col items-center justify-center px-container-padding"
    >
      <div className="w-full max-w-3xl flex flex-col items-center">
        {fileErrorMsg && (
          <div className="w-full p-4 mb-6 bg-error-container/20 border border-error/40 text-error rounded text-body-sm font-semibold">
            {fileErrorMsg}
          </div>
        )}

        <div
          onClick={() => fileInputRef.current?.click()}
          className={`w-full aspect-[21/9] border-2 border-dashed border-outline-variant bg-surface-container-low rounded-xl flex flex-col items-center justify-center gap-4 transition-all duration-300 cursor-pointer group hover:border-primary/50 relative overflow-hidden ${
            isDraggingOverLanding ? "drag-active" : ""
          }`}
        >
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(#bec6e0 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          ></div>
          <div className="bg-surface-container-high w-16 h-16 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform text-primary">
            <UploadCloud size={30} />
          </div>
          <div className="text-center z-10">
            <h2 className="font-headline-md text-headline-md text-on-surface mb-1">
              {t.dragDropTitle}
            </h2>
            <p className="text-on-surface-variant font-body-sm text-body-sm">{t.dragDropSub}</p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <span className="text-outline font-label-caps text-label-caps uppercase tracking-widest text-[10px]">
                {t.encoding}:
              </span>
              <select
                value={encoding}
                onChange={(e) => {
                  e.stopPropagation();
                  setEncoding(e.target.value as "utf-8" | "windows-1251");
                }}
                className="bg-surface-container border border-outline-variant text-on-surface text-[11px] font-mono-sm px-1.5 py-0.5 rounded cursor-pointer"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="utf-8">UTF-8</option>
                <option value="windows-1251">CP-1251</option>
              </select>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ass,.srt,.vtt"
            multiple
            onChange={(e) => e.target.files && handleUploadFiles(e.target.files)}
            className="hidden"
          />
        </div>

        <div className="w-full mt-8 text-on-surface-variant border-t border-outline-variant/30 pt-4 font-mono-sm text-[11px]">
          <div className="flex gap-6">
            <span className="flex items-center gap-2">
              <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                ⇅ Keys
              </kbd>
              <span className="text-on-surface-variant">Navigate</span>
            </span>
            <span className="flex items-center gap-2">
              <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                Space
              </kbd>
              <span className="text-on-surface-variant">Toggle Status</span>
            </span>
            <span className="flex items-center gap-2">
              <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                Ctrl+Alt+T
              </kbd>
              <span className="text-on-surface-variant">Clear Tags</span>
            </span>
            <span className="flex items-center gap-2">
              <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
                Ctrl+E
              </kbd>
              <span className="text-on-surface-variant">Export</span>
            </span>
          </div>
        </div>
      </div>
    </main>
  );
};
