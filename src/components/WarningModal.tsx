import { Modal } from "@components/ui/Modal";
import React from "react";

interface WarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
}

export const WarningModal: React.FC<WarningModalProps> = ({ isOpen, onClose, message }) => {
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
            ОК
          </button>
        </div>
      }
    >
      <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{message}</p>
    </Modal>
  );
};
