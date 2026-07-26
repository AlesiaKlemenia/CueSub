import { RotateCcw, Settings, X } from "lucide-react";
import React from "react";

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

  if (!isOpen) return null;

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
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm select-none p-4"
    >
      <div className="w-full max-w-md bg-surface border border-outline-variant shadow-2xl rounded overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
          <div className="flex items-center gap-2 text-primary">
            <Settings size={18} />
            <h3 className="font-headline-md text-headline-md text-on-surface">
              {t.rulesSettingsTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface transition-colors p-1 hover:bg-surface-container-high rounded"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6 text-left">
          <div className="space-y-4">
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
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-outline-variant bg-surface-container-low flex justify-between items-center">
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
      </div>
    </div>
  );
};
