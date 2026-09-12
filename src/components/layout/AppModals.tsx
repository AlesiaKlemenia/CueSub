import { RulesSettingsModal } from "@components/RulesSettingsModal";
import { WarningModal } from "@components/WarningModal";
import { useSubtitles } from "@features/subtitles/context/SubtitleContext";
import { ValidationRulesConfig } from "@types";
import { TranslationSchema } from "@utils/i18n";
import { Dispatch, FC, SetStateAction } from "react";

export interface AppModalsProps {
  warningOpen: boolean;
  settingsOpen: boolean;
  validationConfig?: ValidationRulesConfig;
  t: TranslationSchema;
  onCloseWarning: () => void;
  onConfirmWarning?: () => void;
  onCloseSettings: () => void;
  onChangeConfig?: Dispatch<SetStateAction<ValidationRulesConfig>>;
}

export const AppModals: FC<AppModalsProps> = ({
  warningOpen,
  settingsOpen,
  validationConfig,
  t,
  onCloseWarning,
  onConfirmWarning,
  onCloseSettings,
  onChangeConfig,
}) => {
  const {
    validationConfig: contextConfig,
    setValidationConfig: contextSetConfig,
    fileWarningModal,
    setFileWarningModal,
  } = useSubtitles();

  const currentConfig = validationConfig ?? contextConfig;
  const currentChangeConfig = onChangeConfig ?? contextSetConfig;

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
        closeLabel={t.gotIt ?? "Got it"}
        t={t}
      />

      <RulesSettingsModal
        isOpen={settingsOpen}
        onClose={onCloseSettings}
        config={currentConfig}
        onChangeConfig={currentChangeConfig}
        t={t}
      />
    </>
  );
};
