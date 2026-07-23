import { AlertTriangle, X } from "lucide-react";
import React from "react";

interface WarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
}

export const WarningModal: React.FC<WarningModalProps> = ({ isOpen, onClose, message }) => {
  if (!isOpen) return null;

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
          <div className="flex items-center gap-2 text-tertiary">
            <AlertTriangle size={20} />
          </div>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface transition-colors p-1 hover:bg-surface-container-high rounded"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-4">
          <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
            {message}
          </p>
          <div className="flex justify-end pt-2">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-primary text-on-primary font-label-caps text-label-caps rounded hover:opacity-90 active:scale-95 transition-all shadow-sm"
            >
              ОК
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
