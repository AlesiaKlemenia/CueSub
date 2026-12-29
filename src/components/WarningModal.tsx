import { Modal } from "@components/ui/Modal";
import { type TranslationSchema } from "@utils/i18n";
import { type FC } from "react";

interface WarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: (() => void) | undefined;
  title?: string;
  message: string;
  confirmText?: string;
  closeLabel?: string;
  t: TranslationSchema;
}

export const WarningModal: FC<WarningModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  closeLabel,
  t,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClassName="max-w-md"
      title={title ?? t.warningTitle}
      t={t}
      footer={
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-surface-container-high text-on-surface font-label-caps text-label-caps rounded hover:bg-surface-container-highest transition-all"
          >
            {closeLabel ?? t.cancelExport}
          </button>
          {onConfirm && (
            <button
              onClick={onConfirm}
              className="px-4 py-2 bg-primary text-on-primary font-label-caps text-label-caps rounded hover:opacity-90 active:scale-95 transition-all shadow-sm"
            >
              {confirmText ?? t.confirmExport}
            </button>
          )}
        </div>
      }
    >
      <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{message}</p>
    </Modal>
  );
};
