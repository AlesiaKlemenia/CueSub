import { ContactModal } from "@components/ContactModal";
import { RulesSettingsModal } from "@components/RulesSettingsModal";
import { WarningModal } from "@components/WarningModal";
import { FeedbackData } from "@hooks/useFeedbackSubmit";
import { ValidationRulesConfig } from "@types";
import { TranslationSchema } from "@utils/i18n";
import { Dispatch, FC, SetStateAction } from "react";

export interface AppModalsProps {
  supportOpen: boolean;
  warningOpen: boolean;
  settingsOpen: boolean;
  validationConfig: ValidationRulesConfig;
  t: TranslationSchema;
  onCloseSupport: () => void;
  onSubmitFeedback: (data: FeedbackData) => Promise<boolean>;
  onCloseWarning: () => void;
  onConfirmWarning?: () => void;
  onCloseSettings: () => void;
  onChangeConfig: Dispatch<SetStateAction<ValidationRulesConfig>>;
}

export const AppModals: FC<AppModalsProps> = ({
  supportOpen,
  warningOpen,
  settingsOpen,
  validationConfig,
  t,
  onCloseSupport,
  onSubmitFeedback,
  onCloseWarning,
  onConfirmWarning,
  onCloseSettings,
  onChangeConfig,
}) => {
  return (
    <>
      <ContactModal
        isOpen={supportOpen}
        onClose={onCloseSupport}
        onSubmit={onSubmitFeedback}
        t={t}
      />

      <WarningModal
        isOpen={warningOpen}
        onClose={onCloseWarning}
        onConfirm={onConfirmWarning}
        message={t.warningDesc}
        t={t}
      />

      <RulesSettingsModal
        isOpen={settingsOpen}
        onClose={onCloseSettings}
        config={validationConfig}
        onChangeConfig={onChangeConfig}
        t={t}
      />
    </>
  );
};
