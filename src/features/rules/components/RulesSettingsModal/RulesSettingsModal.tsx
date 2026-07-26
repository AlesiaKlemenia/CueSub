import { RotateCcw, Settings } from "lucide-react";
import React from "react";

import { Modal } from "../../../../components/ui/Modal";
import { ValidationRulesConfig } from "../../../../types";
import { translations } from "../../../../utils/i18n";
import { useSubtitles } from "../../../subtitles/context";
import { RuleToggleItem } from "./RuleToggleItem";

export interface RulesSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config?: ValidationRulesConfig;
  onChangeConfig?: (newConfig: ValidationRulesConfig) => void;
  t: (typeof translations)["ru"];
}

export const RulesSettingsModal: React.FC<RulesSettingsModalProps> = ({
  isOpen,
  onClose,
  config: propConfig,
  onChangeConfig: propOnChangeConfig,
  t,
}) => {
  const context = useSubtitles();

  const config = propConfig ?? context.validationConfig;
  const onChangeConfig = propOnChangeConfig ?? context.setValidationConfig;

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
    onChangeConfig({
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t.rulesSettingsTitle}
      icon={<Settings size={18} />}
      maxWidthClassName="max-w-md"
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
