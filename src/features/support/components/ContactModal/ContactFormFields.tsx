import React from "react";

import { translations } from "../../../../utils/i18n";

interface ContactFormFieldsProps {
  type: string;
  setType: (type: string) => void;
  description: string;
  setDescription: (desc: string) => void;
  attachDump: boolean;
  setAttachDump: (attach: boolean) => void;
  clearError: () => void;
  t: (typeof translations)["ru"];
}

export const ContactFormFields: React.FC<ContactFormFieldsProps> = ({
  type,
  setType,
  description,
  setDescription,
  attachDump,
  setAttachDump,
  clearError,
  t,
}) => {
  return (
    <>
      {/* Issue Type */}
      <div className="space-y-2">
        <label className="block font-label-caps text-label-caps text-on-surface-variant uppercase">
          {t.issueType}
        </label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="w-full bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md py-2.5 px-3 rounded focus:ring-0 focus:border-primary cursor-pointer focus:outline-none"
        >
          <option value="bug">{t.typeBug}</option>
          <option value="rule">{t.typeFeature}</option>
          <option value="question">{t.typeQuestion}</option>
        </select>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <label className="block font-label-caps text-label-caps text-on-surface-variant uppercase">
          {t.description}
        </label>
        <textarea
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            clearError();
          }}
          className="w-full bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md p-3 rounded focus:ring-0 focus:border-primary resize-none placeholder:text-outline focus:outline-none"
          placeholder={t.descPlaceholder}
          rows={5}
        ></textarea>
      </div>

      {/* Toggle Section */}
      <div className="flex items-start justify-between gap-4 p-4 bg-surface-container-low border border-outline-variant rounded">
        <div className="space-y-1 text-left">
          <p className="font-body-md text-body-md text-on-surface font-semibold">{t.attachDump}</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant opacity-75">
            {t.contactDesc}
          </p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer mt-1">
          <input
            type="checkbox"
            checked={attachDump}
            onChange={(e) => setAttachDump(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-9 h-5 bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
        </label>
      </div>
    </>
  );
};
