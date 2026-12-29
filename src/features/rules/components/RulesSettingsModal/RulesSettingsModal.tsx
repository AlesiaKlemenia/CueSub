import { Modal } from "@components/ui/Modal";
import { DEFAULT_VALIDATION_CONFIG } from "@constants";
import { type ValidationRulesConfig } from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { RotateCcw, Settings } from "lucide-react";
import { type FC } from "react";

import { RuleToggleItem } from "./RuleToggleItem";

export interface RulesSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ValidationRulesConfig;
  onChangeConfig: (newConfig: ValidationRulesConfig) => void;
  t: TranslationSchema;
}

export const RulesSettingsModal: FC<RulesSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  t,
}) => {
  const handleToggleUppercase = (): void => {
    onChangeConfig({
      ...config,
      uppercaseOnly: !config.uppercaseOnly,
    });
  };

  const handleToggleTags = (): void => {
    onChangeConfig({
      ...config,
      containsTags: !config.containsTags,
    });
  };

  const handleToggleSovetRomantica = (): void => {
    onChangeConfig({
      ...config,
      sovetRomantica: !config.sovetRomantica,
    });
  };

  const handleReset = (): void => {
    onChangeConfig(DEFAULT_VALIDATION_CONFIG);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t.rulesSettingsTitle}
      icon={<Settings size={18} />}
      maxWidthClassName="max-w-md"
      t={t}
      footer={
        <div className="flex justify-between items-center">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 py-2 px-3 border border-outline-variant rounded hover:bg-surface-container-high transition-colors font-label-caps text-label-caps hover:text-primary"
          >
            <RotateCcw size={13} />
            <span>{t.reset}</span>
          </button>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-primary text-on-primary font-bold rounded hover:opacity-90 active:scale-95 transition-all font-label-caps text-label-caps shadow-sm"
          >
            {t.close}
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        <RuleToggleItem
          title={t.ruleSignsTitle}
          description={t.ruleSignsDesc}
          badgeText={t.builtin}
          badgeType="builtin"
          checked={true}
          disabled={true}
          disabledTitle={t.alwaysOn}
        />

        <RuleToggleItem
          title={t.ruleUppercase}
          description={t.ruleUppercaseDesc}
          badgeText={t.optional}
          badgeType="optional"
          checked={config.uppercaseOnly}
          onChange={handleToggleUppercase}
        />

        <RuleToggleItem
          title={t.ruleTags}
          description={t.ruleTagsDesc}
          badgeText={t.optional}
          badgeType="optional"
          checked={config.containsTags}
          onChange={handleToggleTags}
        />

        <RuleToggleItem
          title={t.ruleSovetRomantica}
          description={t.ruleSovetRomanticaDesc}
          badgeText={t.optional}
          badgeType="optional"
          checked={config.sovetRomantica}
          onChange={handleToggleSovetRomantica}
        />
      </div>
    </Modal>
  );
};
