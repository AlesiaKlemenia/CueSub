import { Modal } from "@components/ui/Modal";
import { type TranslationSchema } from "@utils/i18n";
import { type FC, type ReactNode } from "react";

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: ReactNode;
  message: ReactNode;
  confirmText?: string;
  cancelText?: string;
  closeLabel?: string;
  isDestructive?: boolean;
  t: TranslationSchema;
}

export const ConfirmModal: FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  closeLabel,
  isDestructive = false,
  t,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      closeLabel={closeLabel ?? t.close}
      maxWidthClassName="max-w-md"
      t={t}
      footer={
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-surface-container-high text-on-surface font-label-caps text-label-caps rounded hover:bg-surface-container-highest transition-all"
          >
            {cancelText ?? t.cancel}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 font-label-caps text-label-caps rounded hover:opacity-90 active:scale-95 transition-all shadow-sm ${
              isDestructive
                ? "bg-error text-on-error font-bold"
                : "bg-primary text-on-primary font-bold"
            }`}
          >
            {confirmText ?? t.ok}
          </button>
        </div>
      }
    >
      <div className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
        {message}
      </div>
    </Modal>
  );
};
