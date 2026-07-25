import { RotateCcw, Settings, X } from "lucide-react";
import React from "react";

import { ValidationRulesConfig } from "../types";
import { translations } from "../utils/i18n";

interface RulesSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ValidationRulesConfig;
  onChangeConfig: (newConfig: ValidationRulesConfig) => void;
  t: (typeof translations)["ru"];
}

export const RulesSettingsModal: React.FC<RulesSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  t,
}) => {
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
            {/* Built-in Rule */}
            <div className="flex items-start justify-between p-3.5 bg-surface-container border border-outline-variant/50 rounded opacity-80">
              <div className="space-y-0.5 max-w-[80%]">
                <div className="flex items-center gap-2">
                  <span className="font-body-md text-body-md text-on-surface font-semibold">
                    {t.ruleSignsTitle}
                  </span>
                  <span className="text-[10px] font-label-caps bg-error-container/20 border border-error/20 text-error px-1 py-0.2 rounded font-bold uppercase">
                    {t.builtin}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant opacity-75">
                  {t.ruleSignsDesc}
                </p>
              </div>
              <label
                className="relative inline-flex items-center cursor-not-allowed mt-1 opacity-60"
                title={t.alwaysOn}
              >
                <input type="checkbox" checked={true} disabled readOnly className="sr-only peer" />
                <div className="w-9 h-5 bg-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4"></div>
              </label>
            </div>

            {/* Additional Rule #1 */}
            <div className="flex items-start justify-between p-3.5 bg-surface-container border border-outline-variant rounded hover:border-outline-variant/80 transition-colors">
              <div className="space-y-0.5 max-w-[80%]">
                <div className="flex items-center gap-2">
                  <span className="font-body-md text-body-md text-on-surface font-semibold">
                    {t.ruleUppercase}
                  </span>
                  <span className="text-[10px] font-label-caps bg-on-tertiary-fixed-variant/10 border border-tertiary/20 text-tertiary px-1 py-0.2 rounded font-bold uppercase">
                    {t.optional}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant opacity-75">
                  {t.ruleUppercaseDesc}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer mt-1">
                <input
                  type="checkbox"
                  checked={config.uppercaseOnly}
                  onChange={handleToggleUppercase}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>

            {/* Additional Rule #2 */}
            <div className="flex items-start justify-between p-3.5 bg-surface-container border border-outline-variant rounded hover:border-outline-variant/80 transition-colors">
              <div className="space-y-0.5 max-w-[80%]">
                <div className="flex items-center gap-2">
                  <span className="font-body-md text-body-md text-on-surface font-semibold">
                    {t.ruleTags}
                  </span>
                  <span className="text-[10px] font-label-caps bg-on-tertiary-fixed-variant/10 border border-tertiary/20 text-tertiary px-1 py-0.2 rounded font-bold uppercase">
                    {t.optional}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant opacity-75">
                  {t.ruleTagsDesc}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer mt-1">
                <input
                  type="checkbox"
                  checked={config.containsTags}
                  onChange={handleToggleTags}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>

            {/* Additional Rule #3 */}
            <div className="flex items-start justify-between p-3.5 bg-surface-container border border-outline-variant rounded hover:border-outline-variant/80 transition-colors">
              <div className="space-y-0.5 max-w-[80%]">
                <div className="flex items-center gap-2">
                  <span className="font-body-md text-body-md text-on-surface font-semibold">
                    {t.ruleSovetRomantica}
                  </span>
                  <span className="text-[10px] font-label-caps bg-on-tertiary-fixed-variant/10 border border-tertiary/20 text-tertiary px-1 py-0.2 rounded font-bold uppercase">
                    {t.optional}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant opacity-75">
                  {t.ruleSovetRomanticaDesc}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer mt-1">
                <input
                  type="checkbox"
                  checked={config.sovetRomantica}
                  onChange={handleToggleSovetRomantica}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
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
