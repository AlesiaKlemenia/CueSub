import { Modal } from "@components/ui/Modal";
import { TranslationSchema } from "@utils/i18n";
import { FC } from "react";

interface WarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  message: string;
  t?: TranslationSchema;
}

export const WarningModal: FC<WarningModalProps> = ({ isOpen, onClose, onConfirm, message, t }) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClassName="max-w-md"
      title={t?.warningTitle ?? "Warning"}
      t={t}
      footer={
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-surface-container-high text-on-surface font-label-caps text-label-caps rounded hover:bg-surface-container-highest transition-all"
          >
            {t?.cancelExport ?? "Return to editing"}
          </button>
          {onConfirm && (
            <button
              onClick={onConfirm}
              className="px-4 py-2 bg-primary text-on-primary font-label-caps text-label-caps rounded hover:opacity-90 active:scale-95 transition-all shadow-sm"
            >
              {t?.confirmExport ?? "Export"}
            </button>
          )}
        </div>
      }
    >
      <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{message}</p>
    </Modal>
  );
};
