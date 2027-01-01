import { ExportAllModal } from "@components/Header/ExportAllModal";
import { WarningModal } from "@components/WarningModal";
import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { type ExportComposition } from "@features/subtitles/utils/exportUtils";
import { type TranslationSchema } from "@utils/i18n";
import { type FC, memo } from "react";

export interface AppModalsProps {
  warningOpen: boolean;
  warningMessage?: string;
  t: TranslationSchema;
  onCloseWarning: () => void;
  onConfirmWarning?: () => void;
  compositionOpen: boolean;
  onCloseComposition: () => void;
  onSelectComposition: (composition: ExportComposition) => void;
  nothingToExportOpen: boolean;
  onCloseNothingToExport: () => void;
}

export const AppModals: FC<AppModalsProps> = memo(
  ({
    warningOpen,
    warningMessage,
    t,
    onCloseWarning,
    onConfirmWarning,
    compositionOpen,
    onCloseComposition,
    onSelectComposition,
    nothingToExportOpen,
    onCloseNothingToExport,
  }) => {
    const { fileWarningModal } = useSubtitleData();
    const { setFileWarningModal } = useSubtitleActions();

    return (
      <>
        <WarningModal
          isOpen={warningOpen}
          onClose={onCloseWarning}
          onConfirm={onConfirmWarning}
          message={warningMessage ?? t.warningDesc}
          t={t}
        />

        <ExportAllModal
          isOpen={compositionOpen}
          onClose={onCloseComposition}
          onSelect={onSelectComposition}
          t={t}
        />

        <WarningModal
          isOpen={nothingToExportOpen}
          onClose={onCloseNothingToExport}
          title={t.nothingToExportTitle}
          message={t.nothingToExportDesc}
          closeLabel={t.gotIt}
          t={t}
        />

        <WarningModal
          isOpen={Boolean(fileWarningModal?.isOpen)}
          onClose={() => setFileWarningModal(null)}
          title={fileWarningModal?.title ?? t.warningNonStandardAssTitle}
          message={fileWarningModal?.message ?? ""}
          closeLabel={t.gotIt}
          t={t}
        />
      </>
    );
  }
);

AppModals.displayName = "AppModals";
