import { Check, Loader2, Send, X } from "lucide-react";
import React, { useState } from "react";

import { translations } from "../../../../utils/i18n";
import { ContactFormFields } from "./ContactFormFields";

export interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { type: string; description: string; attachDump: boolean }) => Promise<boolean>;
  t: (typeof translations)["ru"];
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose, onSubmit, t }) => {
  const [type, setType] = useState("bug");
  const [description, setDescription] = useState("");
  const [attachDump, setAttachDump] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent<Element>): Promise<void> => {
    e.preventDefault();
    if (!description.trim()) {
      setErrorMsg(t.descPlaceholder);
      return;
    }

    setErrorMsg("");
    setLoading(true);

    try {
      const result = await onSubmit({ type, description, attachDump });
      if (result) {
        setSuccess(true);
        setDescription("");
        setTimeout(() => {
          setSuccess(false);
          onClose();
        }, 2000);
      } else {
        setErrorMsg(t.sendError);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(t.sendError);
    } finally {
      setLoading(false);
    }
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
      <div className="w-full max-w-xl bg-surface border border-outline-variant shadow-2xl rounded overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
          <div>
            <h3 className="font-headline-md text-headline-md text-on-surface">{t.contactTitle}</h3>
          </div>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface transition-colors p-1 hover:bg-surface-container-high rounded"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-error-container/20 border border-error/50 text-error rounded text-body-sm">
              {errorMsg}
            </div>
          )}

          <ContactFormFields
            type={type}
            setType={setType}
            description={description}
            setDescription={setDescription}
            attachDump={attachDump}
            setAttachDump={setAttachDump}
            clearError={() => setErrorMsg("")}
            t={t}
          />

          {/* Footer / Submit */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex gap-3 justify-end w-full">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 border border-outline-variant font-label-caps text-label-caps hover:bg-surface-container-high transition-colors rounded hover:text-primary"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={loading || success}
                className={`flex items-center gap-2 px-6 py-2 font-label-caps text-label-caps rounded transition-all shadow-sm ${
                  success
                    ? "bg-emerald-600 text-white shadow-emerald-500/10 cursor-default"
                    : "bg-primary text-on-primary hover:opacity-90 active:scale-95 disabled:opacity-55"
                }`}
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>{t.sending}</span>
                  </>
                ) : success ? (
                  <>
                    <Check size={14} />
                    <span>{t.sentSuccess}</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>{t.send}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
