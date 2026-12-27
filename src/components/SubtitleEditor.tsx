import { EDITOR_DEBOUNCE_MS } from "@constants";
import { SubtitleEditorPatch, SubtitleItem } from "@types";
import { TranslationSchema } from "@utils/i18n";
import { Sparkles } from "lucide-react";
import { FC, useCallback, useEffect, useRef, useState } from "react";

interface SubtitleEditorProps {
  item: SubtitleItem | null;
  onSave: (sourceItemId: string, patch: SubtitleEditorPatch) => void;
  onClearTags: () => void;
  availableStyles: string[];
  availableActors: string[];
  availableEffects: string[];
  isAssFile: boolean;
  hasSelectedItems: boolean;
  t: TranslationSchema;
}

/** Validates timecode format HH:MM:SS.mmm — returns true if valid */
function isValidTimecode(value: string): boolean {
  return /^\d{2}:\d{2}:\d{2}\.\d{3}$/.test(value);
}

export const SubtitleEditor: FC<SubtitleEditorProps> = ({
  item,
  onSave,
  onClearTags,
  availableStyles,
  availableActors,
  availableEffects,
  isAssFile,
  hasSelectedItems,
  t,
}) => {
  // Local state for all editable fields — decoupled from parent to enable debounce
  const [localStartTime, setLocalStartTime] = useState("");
  const [localEndTime, setLocalEndTime] = useState("");
  const [localStyle, setLocalStyle] = useState("");
  const [localActor, setLocalActor] = useState("");
  const [localEffect, setLocalEffect] = useState("");
  const [localContent, setLocalContent] = useState("");

  // Timecode validation errors
  const [startTimeError, setStartTimeError] = useState(false);
  const [endTimeError, setEndTimeError] = useState(false);

  // Debounce timer ref
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Ref to accumulate pending changes to prevent stale closures during rapid multi-field updates
  const pendingChangesRef = useRef<SubtitleEditorPatch>({});

  // Sync local state when the selected item changes from outside
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    pendingChangesRef.current = {};

    setLocalStartTime(item?.startTime ?? "");
    setLocalEndTime(item?.endTime ?? "");
    setLocalStyle(item?.style ?? "");
    setLocalActor(item?.actor ?? "");
    setLocalEffect(item?.effect ?? "");
    setLocalContent(item?.content ?? "");
    setStartTimeError(false);
    setEndTimeError(false);
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- reset on item change only

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      pendingChangesRef.current = {};
    };
  }, []);

  const handleChange = useCallback(
    (field: keyof SubtitleEditorPatch, value: string): void => {
      if (!item) return;

      // Update local state immediately for responsive UI
      switch (field) {
        case "startTime":
          setLocalStartTime(value);
          break;
        case "endTime":
          setLocalEndTime(value);
          break;
        case "style":
          setLocalStyle(value);
          break;
        case "actor":
          setLocalActor(value);
          break;
        case "effect":
          setLocalEffect(value);
          break;
        case "content":
          setLocalContent(value);
          break;
      }

      pendingChangesRef.current = { ...pendingChangesRef.current, [field]: value };

      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      // Debounce the save to parent with accumulated changes
      debounceRef.current = setTimeout(() => {
        onSave(item.id, pendingChangesRef.current);
        pendingChangesRef.current = {};
      }, EDITOR_DEBOUNCE_MS);
    },
    [item, onSave]
  );

  const handleTimecodeBlur = useCallback(
    (field: "startTime" | "endTime") => {
      const value = field === "startTime" ? localStartTime : localEndTime;
      const setError = field === "startTime" ? setStartTimeError : setEndTimeError;

      if (value && !isValidTimecode(value)) {
        setError(true);
      } else {
        setError(false);
      }
    },
    [localStartTime, localEndTime]
  );

  const timecodeInputClass = (hasError: boolean): string =>
    `w-full bg-surface-container-lowest border font-mono-md text-mono-md text-primary px-3 py-1.5 rounded focus:ring-0 focus:outline-none disabled:bg-surface-container disabled:text-on-surface-variant/40 disabled:cursor-not-allowed ${
      hasError ? "border-error focus:border-error" : "border-outline-variant focus:border-primary"
    }`;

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
              value={localStartTime}
              disabled={!item}
              onChange={(e) => handleChange("startTime", e.target.value)}
              onBlur={() => handleTimecodeBlur("startTime")}
              placeholder="00:00:00.000"
              className={timecodeInputClass(startTimeError)}
            />
            {startTimeError && (
              <span className="text-error text-[10px] mt-0.5 block">HH:MM:SS.mmm</span>
            )}
          </div>
          <div className="w-28 md:w-32 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              {t.endTime}
            </label>
            <input
              type="text"
              value={localEndTime}
              disabled={!item}
              onChange={(e) => handleChange("endTime", e.target.value)}
              onBlur={() => handleTimecodeBlur("endTime")}
              placeholder="00:00:00.000"
              className={timecodeInputClass(endTimeError)}
            />
            {endTimeError && (
              <span className="text-error text-[10px] mt-0.5 block">HH:MM:SS.mmm</span>
            )}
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
                value={localStyle}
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
                {localStyle && !availableStyles.includes(localStyle) && (
                  <option value={localStyle}>{localStyle}</option>
                )}
              </select>
            ) : (
              <input
                type="text"
                value={localStyle}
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
            {isAssFile ? (
              <select
                value={localActor}
                disabled={!item}
                onChange={(e) => handleChange("actor", e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant font-body-sm text-body-sm text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none cursor-pointer disabled:bg-surface-container disabled:cursor-not-allowed"
              >
                <option value="">{t.none}</option>
                {availableActors.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
                {localActor && !availableActors.includes(localActor) && (
                  <option value={localActor}>{localActor}</option>
                )}
              </select>
            ) : (
              <input
                type="text"
                value={localActor}
                disabled
                placeholder="N/A"
                className="w-full bg-surface-container border border-outline-variant font-body-sm text-body-sm text-on-surface-variant/40 px-3 py-1.5 rounded select-none cursor-not-allowed"
              />
            )}
          </div>
          <div className="w-32 md:w-40 flex-shrink-0">
            <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
              {t.effect}
            </label>
            {isAssFile ? (
              <select
                value={localEffect}
                disabled={!item}
                onChange={(e) => handleChange("effect", e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant font-body-sm text-body-sm text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none cursor-pointer disabled:bg-surface-container disabled:cursor-not-allowed"
              >
                <option value="">{t.none}</option>
                {availableEffects.map((ef) => (
                  <option key={ef} value={ef}>
                    {ef}
                  </option>
                ))}
                {localEffect && !availableEffects.includes(localEffect) && (
                  <option value={localEffect}>{localEffect}</option>
                )}
              </select>
            ) : (
              <input
                type="text"
                value={localEffect}
                disabled
                placeholder="N/A"
                className="w-full bg-surface-container border border-outline-variant font-body-sm text-body-sm text-on-surface-variant/40 px-3 py-1.5 rounded select-none cursor-not-allowed"
              />
            )}
          </div>
        </div>

        {/* Content Field */}
        <div className="flex-grow">
          <label className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase">
            {t.content}
          </label>
          <input
            type="text"
            value={localContent}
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
            disabled={!item && !hasSelectedItems}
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
