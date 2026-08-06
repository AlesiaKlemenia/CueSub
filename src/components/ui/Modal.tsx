import { X } from "lucide-react";
import { FC, ReactNode, useEffect } from "react";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  icon?: ReactNode;
  maxWidthClassName?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export const Modal: FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  icon,
  maxWidthClassName = "max-w-md",
  children,
  footer,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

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
      <div
        className={`w-full ${maxWidthClassName} bg-surface border border-outline-variant shadow-2xl rounded overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200`}
      >
        {title && (
          <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
            <div className="flex items-center gap-2 text-primary">
              {icon}
              <h3 className="font-headline-md text-headline-md text-on-surface">{title}</h3>
            </div>
            <button
              onClick={onClose}
              className="text-on-surface-variant hover:text-on-surface transition-colors p-1 hover:bg-surface-container-high rounded"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="p-6">{children}</div>

        {footer && (
          <div className="px-6 py-4 border-t border-outline-variant bg-surface-container-low">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
