import { Sparkles } from "lucide-react";
import React from "react";

import { SubtitleItem } from "../types";
import { translations } from "../utils/i18n";

interface SubtitleEditorProps {
  item: SubtitleItem | null;
  onSave: (updatedItem: SubtitleItem) => void;
  onClearTags: () => void;
  availableStyles: string[];
  isAssFile: boolean;
  hasActiveFile: boolean;
  t: (typeof translations)["ru"];
}

export const SubtitleEditor: React.FC<SubtitleEditorProps> = ({
  item,
  onSave,
  onClearTags,
  availableStyles,
  isAssFile,
  hasActiveFile,
  t,
}) => {
  const handleChange = (field: keyof SubtitleItem, value: string): void => {
    if (!item) return;
    onSave({
      ...item,
      [field]: value,
    });
  };

  const startTime = item ? item.startTime : "";
  const endTime = item ? item.endTime : "";
  const style = item ? item.style : "";
  const actor = item ? item.actor : "";
  const effect = item ? item.effect : "";
  const content = item ? item.content : "";

  return (
    <section className="bg-surface-container-high border-b border-outline-variant p-4 z-30 editor-pane-shadow">
      <div className="flex flex-col xl:flex-row xl:items-end gap-3 max-w-full">
        {/* Timing Fields */}
        <div className="flex gap-3">
          <div className="w-28 md:w-32 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              {t.startTime}
            </label>
            <input
              type="text"
              value={startTime}
              disabled={!item}
              onChange={(e) => handleChange("startTime", e.target.value)}
              placeholder="00:00:00.000"
              className="w-full bg-surface-container-lowest border border-outline-variant font-mono-md text-mono-md text-primary px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none disabled:bg-surface-container disabled:text-on-surface-variant/40 disabled:cursor-not-allowed"
            />
          </div>
          <div className="w-28 md:w-32 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              {t.endTime}
            </label>
            <input
              type="text"
              value={endTime}
              disabled={!item}
              onChange={(e) => handleChange("endTime", e.target.value)}
              placeholder="00:00:00.000"
              className="w-full bg-surface-container-lowest border border-outline-variant font-mono-md text-mono-md text-primary px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none disabled:bg-surface-container disabled:text-on-surface-variant/40 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        {/* ASS-specific Fields */}
        <div className="flex gap-3">
          <div className="w-28 md:w-32 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              {t.style}
            </label>
            {isAssFile ? (
              <select
                value={style}
                disabled={!item}
                onChange={(e) => handleChange("style", e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant font-mono-sm text-mono-sm text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none cursor-pointer disabled:bg-surface-container disabled:cursor-not-allowed"
              >
                <option value="">{t.none}</option>
                {availableStyles.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                {style && !availableStyles.includes(style) && (
                  <option value={style}>{style}</option>
                )}
              </select>
            ) : (
              <input
                type="text"
                value={style}
                disabled
                placeholder="N/A"
                className="w-full bg-surface-container border border-outline-variant font-mono-sm text-mono-sm text-on-surface-variant/40 px-3 py-1.5 rounded select-none cursor-not-allowed"
              />
            )}
          </div>
          <div className="w-32 md:w-40 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              {t.actor}
            </label>
            <input
              type="text"
              value={actor}
              disabled={!item || !isAssFile}
              onChange={(e) => handleChange("actor", e.target.value)}
              placeholder={isAssFile ? t.actor : "N/A"}
              className={`w-full border font-body-sm text-body-sm px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none ${
                item && isAssFile
                  ? "bg-surface-container-lowest border-outline-variant text-on-surface"
                  : "bg-surface-container border-outline-variant text-on-surface-variant/40 cursor-not-allowed"
              }`}
            />
          </div>
          <div className="w-32 md:w-40 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              {t.effect}
            </label>
            <input
              type="text"
              value={effect}
              disabled={!item || !isAssFile}
              onChange={(e) => handleChange("effect", e.target.value)}
              placeholder={isAssFile ? t.effect : "N/A"}
              className={`w-full border font-body-sm text-body-sm px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none ${
                item && isAssFile
                  ? "bg-surface-container-lowest border-outline-variant text-on-surface"
                  : "bg-surface-container border-outline-variant text-on-surface-variant/40 cursor-not-allowed"
              }`}
            />
          </div>
        </div>

        {/* Content Field */}
        <div className="flex-grow">
          <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
            {t.content}
          </label>
          <input
            type="text"
            value={content}
            disabled={!item}
            onChange={(e) => handleChange("content", e.target.value)}
            placeholder={item ? t.content : ""}
            className="w-full bg-surface-container-lowest border border-outline-variant font-body-md text-body-md text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none disabled:bg-surface-container disabled:text-on-surface-variant/40 disabled:cursor-not-allowed"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 flex-shrink-0 mt-3 xl:mt-0 justify-end items-center">
          <button
            type="button"
            onClick={onClearTags}
            disabled={!hasActiveFile}
            className="bg-surface-variant border border-outline-variant px-4 py-1.5 font-label-caps text-label-caps text-on-surface hover:bg-outline-variant transition-colors flex items-center gap-1.5 rounded disabled:opacity-40 disabled:cursor-not-allowed font-bold"
            title={t.clearTagsBtn}
          >
            <Sparkles size={14} />
            <span>{t.clearTags}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
