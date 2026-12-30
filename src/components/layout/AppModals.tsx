import { WarningModal } from "@components/WarningModal";
import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { type TranslationSchema } from "@utils/i18n";
import { type FC, memo } from "react";

export interface AppModalsProps {
  warningOpen: boolean;
  t: TranslationSchema;
  onCloseWarning: () => void;
  onConfirmWarning?: () => void;
}

export const AppModals: FC<AppModalsProps> = memo(
  ({ warningOpen, t, onCloseWarning, onConfirmWarning }) => {
    const { fileWarningModal } = useSubtitleData();
    const { setFileWarningModal } = useSubtitleActions();

    return (
      <>
        <WarningModal
          isOpen={warningOpen}
          onClose={onCloseWarning}
          onConfirm={onConfirmWarning}
          message={t.warningDesc}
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
