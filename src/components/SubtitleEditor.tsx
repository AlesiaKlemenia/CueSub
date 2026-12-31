import { EDITOR_DEBOUNCE_MS } from "@constants";
import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { useSubtitleSelection } from "@features/subtitles/context/SubtitleSelectionContext";
import { type SubtitleEditorPatch, type SubtitleItem } from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { Sparkles } from "lucide-react";
import { type FC, memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

interface SubtitleEditorProps {
  t: TranslationSchema;
}

type EditorField = keyof SubtitleEditorPatch;
type EditorDraft = Record<EditorField, string>;

const EDITOR_FIELDS: readonly EditorField[] = [
  "startTime",
  "endTime",
  "style",
  "actor",
  "effect",
  "content",
];

const EMPTY_DRAFT: EditorDraft = {
  startTime: "",
  endTime: "",
  style: "",
  actor: "",
  effect: "",
  content: "",
};

function getDraftFromItem(item: SubtitleItem | null): EditorDraft {
  if (!item) return { ...EMPTY_DRAFT };
  return {
    startTime: item.startTime,
    endTime: item.endTime,
    style: item.style,
    actor: item.actor,
    effect: item.effect,
    content: item.content,
  };
}

/** Validates timecode format HH:MM:SS.mmm with hours 00-99, minutes/seconds 00-59. */
function isValidTimecode(value: string): boolean {
  const match = /^(\d{2}):(\d{2}):(\d{2})\.(\d{3})$/.exec(value);
  if (!match) return false;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);

  return (
    hours >= 0 && hours <= 99 && minutes >= 0 && minutes <= 59 && seconds >= 0 && seconds <= 59
  );
}

function isTimecodeField(field: EditorField): field is "startTime" | "endTime" {
  return field === "startTime" || field === "endTime";
}

export const SubtitleEditor: FC<SubtitleEditorProps> = memo(({ t }) => {
  const {
    activeFile,
    availableStyles,
    availableActors,
    availableEffects,
    isAssFile,
    historyRevision,
  } = useSubtitleData();
  const { selectedItemId, selectedItemIds } = useSubtitleSelection();
  const { handleSaveEditor, handleClearTags } = useSubtitleActions();

  const item = useMemo(
    () => activeFile?.items.find((i) => i.id === selectedItemId) ?? null,
    [activeFile, selectedItemId]
  );
  const hasSelectedItems = selectedItemIds.length > 0;

  const [draft, setDraft] = useState<EditorDraft>(() => getDraftFromItem(item));

  const idPrefix = useId();
  const fieldIds: Record<EditorField, string> = {
    startTime: `${idPrefix}-start-time`,
    endTime: `${idPrefix}-end-time`,
    style: `${idPrefix}-style`,
    actor: `${idPrefix}-actor`,
    effect: `${idPrefix}-effect`,
    content: `${idPrefix}-content`,
  };
  const startTimeErrorId = `${fieldIds.startTime}-error`;
  const endTimeErrorId = `${fieldIds.endTime}-error`;

  const latestItemRef = useRef<SubtitleItem | null>(item);
  const prevItemRef = useRef<SubtitleItem | null>(item);
  const sourceItemIdRef = useRef<string | null>(item?.id ?? null);
  const pendingRef = useRef<SubtitleEditorPatch>({});
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveRef = useRef(handleSaveEditor);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const handledHistoryRevisionRef = useRef(historyRevision);

  // Keep latest values in refs without writing them during render.
  useEffect(() => {
    latestItemRef.current = item;
    onSaveRef.current = handleSaveEditor;
  });

  const flushPending = useCallback((): void => {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    const pending = pendingRef.current;
    if (Object.keys(pending).length === 0) return;

    pendingRef.current = {};
    const sourceItemId = sourceItemIdRef.current;
    if (sourceItemId !== null) {
      onSaveRef.current(sourceItemId, pending);
    }
  }, []);

  const scheduleFlush = useCallback((): void => {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    if (Object.keys(pendingRef.current).length === 0) return;

    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      flushPending();
    }, EDITOR_DEBOUNCE_MS);
  }, [flushPending]);

  // Flush pending edits of the previous item and load the new item on id change,
  // or sync external field updates for fields that are not being edited.
  useEffect(() => {
    const prevId = prevItemRef.current?.id ?? null;
    const nextId = item?.id ?? null;

    if (prevId !== nextId) {
      flushPending();
      pendingRef.current = {};
      sourceItemIdRef.current = nextId;
      setDraft(getDraftFromItem(item));
      prevItemRef.current = item;
      return;
    }

    if (item) {
      const pending = pendingRef.current;
      setDraft((prevDraft) => {
        let nextDraft: EditorDraft | null = null;

        for (const field of EDITOR_FIELDS) {
          if (field in pending) continue;

          const itemValue = item[field];
          if ((nextDraft ?? prevDraft)[field] !== itemValue) {
            if (nextDraft === null) {
              nextDraft = { ...prevDraft };
            }
            nextDraft[field] = itemValue;
          }
        }

        return nextDraft ?? prevDraft;
      });
    }

    prevItemRef.current = item;
  }, [item, flushPending]);

  // External undo/redo must cancel a pending debounced draft, otherwise the old text
  // would be committed after the restored item is shown.
  useEffect(() => {
    if (handledHistoryRevisionRef.current === historyRevision) return;
    handledHistoryRevisionRef.current = historyRevision;

    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    pendingRef.current = {};
    sourceItemIdRef.current = item?.id ?? null;
    prevItemRef.current = item;
    setDraft(getDraftFromItem(item));
  }, [historyRevision, item]);

  // Flush pending edits on unmount and always clear the debounce timer.
  useEffect(() => {
    return () => {
      flushPending();
    };
  }, [flushPending]);

  // Auto-grow the content textarea with its content.
  useEffect(() => {
    const textarea = contentRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    if (textarea.scrollHeight > 0) {
      textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
    }
  }, [draft.content]);

  const handleChange = useCallback(
    (field: EditorField, value: string): void => {
      if (!latestItemRef.current) return;

      setDraft((prevDraft) => ({ ...prevDraft, [field]: value }));

      const invalidTimecode = isTimecodeField(field) && !isValidTimecode(value);
      if (invalidTimecode) {
        if (field in pendingRef.current) {
          const nextPending = { ...pendingRef.current };
          delete nextPending[field];
          pendingRef.current = nextPending;
        }
      } else {
        pendingRef.current = { ...pendingRef.current, [field]: value };
      }

      scheduleFlush();
    },
    [scheduleFlush]
  );

  const hasItem = item !== null;
  const startTimeError = hasItem && !isValidTimecode(draft.startTime);
  const endTimeError = hasItem && !isValidTimecode(draft.endTime);

  const timecodeInputClass = (hasError: boolean): string =>
    `w-full bg-surface-container-lowest border font-mono-md text-mono-md text-primary px-3 py-1.5 rounded focus:ring-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:bg-surface-container disabled:text-on-surface-variant/40 disabled:cursor-not-allowed ${
      hasError ? "border-error focus:border-error" : "border-outline-variant focus:border-primary"
    }`;

  const selectClass =
    "w-full bg-surface-container-lowest border border-outline-variant font-body-sm text-body-sm text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 cursor-pointer disabled:bg-surface-container disabled:cursor-not-allowed";

  const disabledFieldClass =
    "w-full bg-surface-container border border-outline-variant font-body-sm text-body-sm text-on-surface-variant/40 px-3 py-1.5 rounded select-none cursor-not-allowed";

  return (
    <section className="bg-surface-container-high border-b border-outline-variant p-4 z-30 editor-pane-shadow">
      <div className="flex flex-col xl:flex-row xl:items-end gap-3 max-w-full">
        {/* Timing Fields */}
        <div className="flex gap-3">
          <div className="w-28 md:w-32 flex-shrink-0">
            <label
              htmlFor={fieldIds.startTime}
              className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase"
            >
              {t.startTime}
            </label>
            <input
              id={fieldIds.startTime}
              name="startTime"
              type="text"
              autoComplete="off"
              value={draft.startTime}
              disabled={!item}
              onChange={(e) => handleChange("startTime", e.target.value)}
              placeholder="00:00:00.000"
              aria-invalid={startTimeError}
              aria-describedby={startTimeError ? startTimeErrorId : undefined}
              className={timecodeInputClass(startTimeError)}
            />
            {startTimeError && (
              <span
                id={startTimeErrorId}
                role="alert"
                className="text-error text-[10px] mt-0.5 block"
              >
                {t.timecodeFormatError}
              </span>
            )}
          </div>
          <div className="w-28 md:w-32 flex-shrink-0">
            <label
              htmlFor={fieldIds.endTime}
              className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase"
            >
              {t.endTime}
            </label>
            <input
              id={fieldIds.endTime}
              name="endTime"
              type="text"
              autoComplete="off"
              value={draft.endTime}
              disabled={!item}
              onChange={(e) => handleChange("endTime", e.target.value)}
              placeholder="00:00:00.000"
              aria-invalid={endTimeError}
              aria-describedby={endTimeError ? endTimeErrorId : undefined}
              className={timecodeInputClass(endTimeError)}
            />
            {endTimeError && (
              <span
                id={endTimeErrorId}
                role="alert"
                className="text-error text-[10px] mt-0.5 block"
              >
                {t.timecodeFormatError}
              </span>
            )}
          </div>
        </div>

        {/* ASS-specific Fields */}
        <div className="flex gap-3">
          <div className="w-28 md:w-32 flex-shrink-0">
            <label
              htmlFor={fieldIds.style}
              className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase"
            >
              {t.style}
            </label>
            {isAssFile ? (
              <select
                id={fieldIds.style}
                name="style"
                value={draft.style}
                disabled={!item}
                onChange={(e) => handleChange("style", e.target.value)}
                className={selectClass}
              >
                <option value="">{t.none}</option>
                {availableStyles.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                {draft.style && !availableStyles.includes(draft.style) && (
                  <option value={draft.style}>{draft.style}</option>
                )}
              </select>
            ) : (
              <input
                id={fieldIds.style}
                name="style"
                type="text"
                autoComplete="off"
                value={draft.style}
                disabled
                placeholder="N/A"
                className={disabledFieldClass}
              />
            )}
          </div>
          <div className="w-32 md:w-40 flex-shrink-0">
            <label
              htmlFor={fieldIds.actor}
              className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase"
            >
              {t.actor}
            </label>
            {isAssFile ? (
              <select
                id={fieldIds.actor}
                name="actor"
                value={draft.actor}
                disabled={!item}
                onChange={(e) => handleChange("actor", e.target.value)}
                className={selectClass}
              >
                <option value="">{t.none}</option>
                {availableActors.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
                {draft.actor && !availableActors.includes(draft.actor) && (
                  <option value={draft.actor}>{draft.actor}</option>
                )}
              </select>
            ) : (
              <input
                id={fieldIds.actor}
                name="actor"
                type="text"
                autoComplete="off"
                value={draft.actor}
                disabled
                placeholder="N/A"
                className={disabledFieldClass}
              />
            )}
          </div>
          <div className="w-32 md:w-40 flex-shrink-0">
            <label
              htmlFor={fieldIds.effect}
              className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase"
            >
              {t.effect}
            </label>
            {isAssFile ? (
              <select
                id={fieldIds.effect}
                name="effect"
                value={draft.effect}
                disabled={!item}
                onChange={(e) => handleChange("effect", e.target.value)}
                className={selectClass}
              >
                <option value="">{t.none}</option>
                {availableEffects.map((ef) => (
                  <option key={ef} value={ef}>
                    {ef}
                  </option>
                ))}
                {draft.effect && !availableEffects.includes(draft.effect) && (
                  <option value={draft.effect}>{draft.effect}</option>
                )}
              </select>
            ) : (
              <input
                id={fieldIds.effect}
                name="effect"
                type="text"
                autoComplete="off"
                value={draft.effect}
                disabled
                placeholder="N/A"
                className={disabledFieldClass}
              />
            )}
          </div>
        </div>

        {/* Content Field */}
        <div className="flex-grow">
          <label
            htmlFor={fieldIds.content}
            className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase"
          >
            {t.content}
          </label>
          <textarea
            ref={contentRef}
            id={fieldIds.content}
            name="content"
            rows={1}
            autoComplete="off"
            value={draft.content}
            disabled={!item}
            onChange={(e) => handleChange("content", e.target.value)}
            placeholder={item ? t.content : ""}
            className="w-full min-h-[34px] max-h-40 resize-none overflow-y-auto whitespace-pre-wrap bg-surface-container-lowest border border-outline-variant font-body-md text-body-md text-on-surface px-3 py-1.5 rounded focus:border-primary focus:ring-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:bg-surface-container disabled:text-on-surface-variant/40 disabled:cursor-not-allowed"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 flex-shrink-0 mt-3 xl:mt-0 justify-end items-center">
          <button
            type="button"
            onClick={handleClearTags}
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
});

SubtitleEditor.displayName = "SubtitleEditor";
