import { Modal } from "@components/ui/Modal";
import { type ExportComposition } from "@features/subtitles/utils/exportUtils";
import { type TranslationSchema } from "@utils/i18n";
import { FileCode, FileSpreadsheet, Layers } from "lucide-react";
import { type FC, type JSX, useId, useState } from "react";

export interface ExportAllModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (composition: ExportComposition) => void;
  t: TranslationSchema;
}

interface CompositionOption {
  value: ExportComposition;
  label: string;
  icon: JSX.Element;
}

export const ExportAllModal: FC<ExportAllModalProps> = ({ isOpen, onClose, onSelect, t }) => {
  const [selected, setSelected] = useState<ExportComposition>("combined");
  const groupName = useId();

  const options: CompositionOption[] = [
    {
      value: "vtt",
      label: t.exportOnlyVtt,
      icon: <FileCode size={16} className="text-primary shrink-0" />,
    },
    {
      value: "captions",
      label: t.exportOnlyCaptions,
      icon: <FileSpreadsheet size={16} className="text-primary shrink-0" />,
    },
    {
      value: "combined",
      label: t.exportCombined,
      icon: <Layers size={16} className="text-primary shrink-0" />,
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t.exportCompositionTitle}
      maxWidthClassName="max-w-md"
      t={t}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-surface-container-high text-on-surface font-label-caps text-label-caps rounded hover:bg-surface-container-highest transition-colors"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => onSelect(selected)}
            className="px-4 py-2 bg-primary text-on-primary font-label-caps text-label-caps rounded hover:opacity-90 active:scale-95 transition-colors shadow-sm"
          >
            {t.export}
          </button>
        </div>
      }
    >
      <div role="radiogroup" aria-label={t.exportCompositionTitle} className="flex flex-col gap-2">
        {options.map((option) => {
          const isSelected = selected === option.value;
          return (
            <label
              key={option.value}
              className={`flex items-center gap-3 px-3 py-2.5 rounded border cursor-pointer transition-colors ${
                isSelected
                  ? "border-primary bg-primary/10 text-on-surface"
                  : "border-outline-variant/50 hover:bg-surface-container-high text-on-surface-variant"
              }`}
            >
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={isSelected}
                onChange={() => setSelected(option.value)}
                className="accent-primary"
              />
              {option.icon}
              <span className="font-body-md text-body-md">{option.label}</span>
            </label>
          );
        })}
      </div>
    </Modal>
  );
};
