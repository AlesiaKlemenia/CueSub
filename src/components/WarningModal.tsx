import { Modal } from "@components/ui/Modal";
import { TranslationSchema } from "@utils/i18n";
import { FC } from "react";

interface WarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
  t?: TranslationSchema;
}

export const WarningModal: FC<WarningModalProps> = ({ isOpen, onClose, message, t }) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClassName="max-w-md"
      footer={
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-primary text-on-primary font-label-caps text-label-caps rounded hover:opacity-90 active:scale-95 transition-all shadow-sm"
          >
            {t?.close ?? "OK"}
          </button>
        </div>
      }
    >
      <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{message}</p>
    </Modal>
  );
};
