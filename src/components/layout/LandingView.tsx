import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { type TranslationSchema } from "@utils/i18n";
import { Loader2, UploadCloud } from "lucide-react";
import { type FC, type KeyboardEvent, useRef } from "react";

import { KbdShortcutBar } from "@/components/ui/KbdShortcutBar";

interface LandingViewProps {
  t: TranslationSchema;
}

export const LandingView: FC<LandingViewProps> = ({ t }) => {
  const { fileErrorMsg, isUploading } = useSubtitleData();
  const { handleUploadFiles } = useSubtitleActions();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drag-drop is handled by the parent MainAppContent — no duplicate here

  const openFileDialog = (): void => {
    fileInputRef.current?.click();
  };

  const handleDropzoneKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openFileDialog();
    }
  };

  return (
    <main className="flex-1 w-full pt-12 flex flex-col items-center justify-center px-container-padding">
      <div className="w-full max-w-3xl flex flex-col items-center">
        {fileErrorMsg && (
          <div
            role="alert"
            aria-live="polite"
            className="w-full p-4 mb-6 bg-error-container/20 border border-error/40 text-error rounded text-body-sm font-semibold whitespace-pre-line"
          >
            {fileErrorMsg}
          </div>
        )}

        <div className="w-full flex flex-col items-center">
          <button
            type="button"
            onClick={openFileDialog}
            onKeyDown={handleDropzoneKeyDown}
            tabIndex={0}
            aria-label={t.dragDropTitle}
            aria-busy={isUploading}
            className="w-full aspect-[21/9] border-2 border-dashed border-outline-variant bg-surface-container-low rounded-xl flex flex-col items-center justify-center gap-4 transition-all duration-300 cursor-pointer group hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary relative overflow-hidden"
          >
            <div
              className="absolute inset-0 opacity-[0.03] pointer-events-none"
              style={{
                backgroundImage: "radial-gradient(#bec6e0 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            ></div>
            {isUploading ? (
              <div className="flex flex-col items-center gap-3 z-10">
                <Loader2 size={30} className="text-primary animate-spin" />
                <p className="text-on-surface-variant font-body-sm text-body-sm">
                  {t.dragDropSub}...
                </p>
              </div>
            ) : (
              <>
                <div className="bg-surface-container-high w-16 h-16 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform text-primary">
                  <UploadCloud size={30} />
                </div>
                <div className="text-center z-10">
                  <h2 className="font-headline-md text-headline-md text-on-surface mb-1">
                    {t.dragDropTitle}
                  </h2>
                  <p className="text-on-surface-variant font-body-sm text-body-sm">
                    {t.dragDropSub}
                  </p>
                </div>
              </>
            )}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".ass,.srt,.vtt"
            multiple
            onChange={(e) => {
              if (e.target.files) handleUploadFiles(e.target.files);
              // Reset input so the same file can be re-selected
              e.target.value = "";
            }}
            className="hidden"
          />
        </div>

        <div className="w-full mt-8 text-on-surface-variant border-t border-outline-variant/30 pt-4 font-mono-sm text-[11px]">
          <KbdShortcutBar
            shortcuts={[
              { shortcut: "⇅ Keys", label: t.navigate },
              { shortcut: "Space", label: t.toggleStatus },
              { shortcut: "Ctrl+Alt+T", label: t.clearTags },
              { shortcut: "Ctrl+E", label: t.fastExport },
            ]}
          />
        </div>
      </div>
    </main>
  );
};
