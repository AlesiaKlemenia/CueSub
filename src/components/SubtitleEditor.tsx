import { EDITOR_DEBOUNCE_MS } from "@constants";
import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { useSubtitleSelection } from "@features/subtitles/context/SubtitleSelectionContext";
import { type SubtitleItem } from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { Sparkles } from "lucide-react";
import { type FC, memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

interface SubtitleEditorProps {
  t: TranslationSchema;
}

export const SubtitleEditor: FC<SubtitleEditorProps> = memo(({ t }) => {
  const { activeFile, historyRevision } = useSubtitleData();
  const { selectedItemId, selectedItemIds } = useSubtitleSelection();
  const { handleSaveEditor, handleClearTags } = useSubtitleActions();

  const item = useMemo(
    () => activeFile?.items.find((i) => i.id === selectedItemId) ?? null,
    [activeFile, selectedItemId]
  );
  const hasSelectedItems = selectedItemIds.length > 0;

  const [content, setContent] = useState<string>(() => item?.content ?? "");

  const contentId = `${useId()}-content`;

  const latestItemRef = useRef<SubtitleItem | null>(item);
  const prevItemRef = useRef<SubtitleItem | null>(item);
  const sourceItemIdRef = useRef<string | null>(item?.id ?? null);
  const pendingContentRef = useRef<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveRef = useRef(handleSaveEditor);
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

    const pendingContent = pendingContentRef.current;
    if (pendingContent === null) return;

    pendingContentRef.current = null;
    const sourceItemId = sourceItemIdRef.current;
    if (sourceItemId !== null) {
      onSaveRef.current(sourceItemId, { content: pendingContent });
    }
  }, []);

  const scheduleFlush = useCallback((): void => {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    if (pendingContentRef.current === null) return;

    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      flushPending();
    }, EDITOR_DEBOUNCE_MS);
  }, [flushPending]);

  // Flush pending edits of the previous item and load the new item on id change,
  // or sync external content updates when the user is not editing.
  useEffect(() => {
    const prevId = prevItemRef.current?.id ?? null;
    const nextId = item?.id ?? null;

    if (prevId !== nextId) {
      flushPending();
      pendingContentRef.current = null;
      sourceItemIdRef.current = nextId;
      setContent(item?.content ?? "");
      prevItemRef.current = item;
      return;
    }

    if (item && pendingContentRef.current === null) {
      setContent((prevContent) => (prevContent === item.content ? prevContent : item.content));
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
    pendingContentRef.current = null;
    sourceItemIdRef.current = item?.id ?? null;
    prevItemRef.current = item;
    setContent(item?.content ?? "");
  }, [historyRevision, item]);

  // Flush pending edits on unmount and always clear the debounce timer.
  useEffect(() => {
    return () => {
      flushPending();
    };
  }, [flushPending]);

  const handleContentChange = useCallback(
    (value: string): void => {
      if (!latestItemRef.current) return;

      setContent(value);
      pendingContentRef.current = value;
      scheduleFlush();
    },
    [scheduleFlush]
  );

  return (
    <section className="bg-surface-container-high border-b border-outline-variant p-4 z-30 editor-pane-shadow">
      <div className="flex flex-col xl:flex-row xl:items-end gap-3 max-w-full">
        {/* Content Field */}
        <div className="flex-grow min-w-0">
          <label
            htmlFor={contentId}
            className="block font-label-caps text-label-caps text-on-surface-variant mb-1 uppercase"
          >
            {t.content}
          </label>
          <textarea
            id={contentId}
            name="content"
            rows={1}
            autoComplete="off"
            value={content}
            disabled={!item}
            onChange={(e) => handleContentChange(e.target.value)}
            placeholder={item ? t.content : ""}
            className="w-full h-8 py-[5px] resize-none overflow-y-auto whitespace-pre-wrap bg-surface-container-lowest border border-outline-variant font-body-md text-body-md text-on-surface px-3 rounded focus:border-primary focus:ring-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:bg-surface-container disabled:text-on-surface-variant/40 disabled:cursor-not-allowed"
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
