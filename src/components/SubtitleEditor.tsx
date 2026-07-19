import { Save, Sparkles } from "lucide-react";
import React, { useEffect, useState } from "react";

import { SubtitleItem, ValidationRulesConfig } from "../types";
import { calculateStatus, getValidationReasons } from "../utils/validation";

interface SubtitleEditorProps {
  item: SubtitleItem | null;
  onSave: (updatedItem: SubtitleItem) => void;
  onClearTags: () => void;
  availableStyles: string[];
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
}

export const SubtitleEditor: React.FC<SubtitleEditorProps> = ({
  item,
  onSave,
  onClearTags,
  availableStyles,
  isAssFile,
  validationConfig,
}) => {
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [style, setStyle] = useState("");
  const [actor, setActor] = useState("");
  const [content, setContent] = useState("");

  // Sync state when selected item changes
  useEffect(() => {
    if (item) {
      setStartTime(item.startTime);
      setEndTime(item.endTime);
      setStyle(item.style);
      setActor(item.actor);
      setContent(item.content);
    } else {
      setStartTime("");
      setEndTime("");
      setStyle("");
      setActor("");
      setContent("");
    }
  }, [item]);

  if (!item) {
    return (
      <section className="bg-surface-container-high border-b border-outline-variant p-4 z-30 editor-pane-shadow h-24 flex items-center justify-center text-on-surface-variant opacity-60 text-body-md select-none">
        Select a subtitle line from the table below to edit its contents.
      </section>
    );
  }

  const handleSave = (): void => {
    onSave({
      ...item,
      startTime,
      endTime,
      style,
      actor,
      content,
    });
  };

  const handleClearTags = (): void => {
    onClearTags();
  };

  return (
    <section className="bg-surface-container-high border-b border-outline-variant p-4 z-30 editor-pane-shadow">
      <div className="flex flex-col md:flex-row md:items-end gap-3 max-w-full">
        {/* Timing Fields */}
        <div className="flex gap-3">
          <div className="w-28 md:w-32 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              Start Time
            </label>
            <input
              type="text"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              placeholder="00:00:00.000"
              className="w-full bg-surface-container-lowest border border-outline-variant font-mono-md text-mono-md text-primary px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none"
            />
          </div>
          <div className="w-28 md:w-32 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              End Time
            </label>
            <input
              type="text"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              placeholder="00:00:00.000"
              className="w-full bg-surface-container-lowest border border-outline-variant font-mono-md text-mono-md text-primary px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none"
            />
          </div>
        </div>

        {/* ASS-specific Fields */}
        <div className="flex gap-3">
          <div className="w-28 md:w-32 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              Style
            </label>
            {isAssFile ? (
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant font-mono-sm text-mono-sm text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none cursor-pointer"
              >
                <option value="">(None)</option>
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
              Actor
            </label>
            <input
              type="text"
              value={actor}
              disabled={!isAssFile}
              onChange={(e) => setActor(e.target.value)}
              placeholder={isAssFile ? "Character name" : "N/A"}
              className={`w-full border font-body-sm text-body-sm px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none ${
                isAssFile
                  ? "bg-surface-container-lowest border-outline-variant text-on-surface"
                  : "bg-surface-container border-outline-variant text-on-surface-variant/40 cursor-not-allowed"
              }`}
            />
          </div>
        </div>

        {/* Content Field */}
        <div className="flex-grow">
          <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
            Content
          </label>
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Subtitle text"
            className="w-full bg-surface-container-lowest border border-outline-variant font-body-md text-body-md text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 flex-shrink-0 mt-3 md:mt-0 justify-end items-center">
          {(() => {
            if (!item) return null;
            const reasons = getValidationReasons(item, validationConfig);
            const isManual =
              item.status === "confirmed_sign" &&
              calculateStatus(item, validationConfig) !== "confirmed_sign";

            if (isManual) {
              return (
                <div className="text-xs bg-error-container/20 text-error px-2.5 py-1 rounded border border-error/20 font-semibold select-none">
                  ⚠️ Подтверждено вручную
                </div>
              );
            }
            if (reasons.length > 0) {
              const isRed = item.status === "confirmed_sign";
              const bgClass = isRed
                ? "bg-error-container/20 text-error border-error/20"
                : "bg-on-tertiary-fixed-variant/10 text-tertiary border-tertiary/25";
              return (
                <div
                  className={`text-xs px-2.5 py-1 rounded border font-semibold select-none ${bgClass}`}
                >
                  ⚠️ Правила: {reasons.join(", ")}
                </div>
              );
            }
            return null;
          })()}
          <button
            type="button"
            onClick={handleClearTags}
            className="bg-surface-variant border border-outline-variant px-3 py-1.5 font-label-caps text-label-caps text-on-surface hover:bg-outline-variant transition-colors flex items-center gap-1.5 rounded"
            title="Remove curly brace formatting tags {...}"
          >
            <Sparkles size={14} />
            <span>Clear Tags</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="bg-primary text-on-primary font-bold px-4 py-1.5 font-label-caps text-label-caps rounded flex items-center gap-1.5 hover:opacity-90 active:scale-95 transition-all shadow-sm"
          >
            <Save size={14} />
            <span>Save [⌘S]</span>
          </button>
        </div>
      </div>
    </section>
  );
};
