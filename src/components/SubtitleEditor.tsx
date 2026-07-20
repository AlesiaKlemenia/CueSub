import { Save, Sparkles } from "lucide-react";
import React, { useEffect, useState } from "react";

import { SubtitleItem, ValidationRulesConfig } from "../types";

interface SubtitleEditorProps {
  item: SubtitleItem | null;
  onSave: (updatedItem: SubtitleItem) => void;
  onClearTags: () => void;
  availableStyles: string[];
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
  hasActiveFile: boolean;
}

export const SubtitleEditor: React.FC<SubtitleEditorProps> = ({
  item,
  onSave,
  onClearTags,
  availableStyles,
  isAssFile,
  hasActiveFile,
}) => {
  const [style, setStyle] = useState("");
  const [actor, setActor] = useState("");
  const [effect, setEffect] = useState("");
  const [content, setContent] = useState("");

  // Sync state when selected item changes
  useEffect(() => {
    if (item) {
      setStyle(item.style);
      setActor(item.actor);
      setEffect(item.effect);
      setContent(item.content);
    } else {
      setStyle("");
      setActor("");
      setEffect("");
      setContent("");
    }
  }, [item]);

  const handleSave = (): void => {
    if (item) {
      onSave({
        ...item,
        style,
        actor,
        effect,
        content,
      });
    }
  };

  const handleClearTags = (): void => {
    onClearTags();
  };

  return (
    <section className="bg-surface-container-high border-b border-outline-variant p-4 z-30 editor-pane-shadow">
      <div className="flex flex-col md:flex-row md:items-end gap-3 max-w-full">
        {/* ASS-specific Fields */}
        <div className="flex gap-3">
          <div className="w-28 md:w-32 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              Style
            </label>
            {isAssFile ? (
              <select
                value={style}
                disabled={!item}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant font-mono-sm text-mono-sm text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none cursor-pointer disabled:bg-surface-container disabled:cursor-not-allowed"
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
              disabled={!item || !isAssFile}
              onChange={(e) => setActor(e.target.value)}
              placeholder={isAssFile ? "Character name" : "N/A"}
              className={`w-full border font-body-sm text-body-sm px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none ${
                item && isAssFile
                  ? "bg-surface-container-lowest border-outline-variant text-on-surface"
                  : "bg-surface-container border-outline-variant text-on-surface-variant/40 cursor-not-allowed"
              }`}
            />
          </div>
          <div className="w-32 md:w-40 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              Effect
            </label>
            <input
              type="text"
              value={effect}
              disabled={!item || !isAssFile}
              onChange={(e) => setEffect(e.target.value)}
              placeholder={isAssFile ? "Effect" : "N/A"}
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
            Content
          </label>
          <input
            type="text"
            value={content}
            disabled={!item}
            onChange={(e) => setContent(e.target.value)}
            placeholder={item ? "Subtitle text" : "Select a subtitle line to edit"}
            className="w-full bg-surface-container-lowest border border-outline-variant font-body-md text-body-md text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none disabled:bg-surface-container disabled:text-on-surface-variant/40 disabled:cursor-not-allowed"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 flex-shrink-0 mt-3 md:mt-0 justify-end items-center">
          <button
            type="button"
            onClick={handleSave}
            disabled={!item}
            className="bg-primary text-on-primary font-bold px-4 py-1.5 font-label-caps text-label-caps rounded flex items-center gap-1.5 hover:opacity-90 active:scale-95 transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
          >
            <Save size={14} />
            <span>Save [⌘S]</span>
          </button>
          <button
            type="button"
            onClick={handleClearTags}
            disabled={!hasActiveFile}
            className="bg-surface-variant border border-outline-variant px-3 py-1.5 font-label-caps text-label-caps text-on-surface hover:bg-outline-variant transition-colors flex items-center gap-1.5 rounded disabled:opacity-40 disabled:cursor-not-allowed"
            title="Remove curly brace formatting tags {...}"
          >
            <Sparkles size={14} />
            <span>Clear Tags</span>
          </button>
        </div>
      </div>
    </section>
  );
};
