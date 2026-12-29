import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { type TranslationSchema } from "@utils/i18n";
import { type FC, memo, useCallback, useMemo } from "react";

import { computeColumnVisibility } from "./SubtitleTable/subtitleColumns";
import { SubtitleTable } from "./SubtitleTable/SubtitleTable";

export interface SubtitleTableContainerProps {
  handleExport: () => void;
  t: TranslationSchema;
}

export const SubtitleTableContainer: FC<SubtitleTableContainerProps> = memo(
  ({ handleExport, t }) => {
    const { activeFile, statusSort } = useSubtitleData();
    const { setStatusSort } = useSubtitleActions();

    const activeItems = activeFile?.items;

    const columnVisibility = useMemo(
      () => computeColumnVisibility(activeItems ?? []),
      [activeItems]
    );

    const sortedItems = useMemo(() => {
      if (!activeItems) return [];
      const items = [...activeItems];

      if (statusSort === "confirmed_sign") {
        return items.filter((item) => item.status === "confirmed_sign");
      }
      if (statusSort === "suspected") {
        return items.filter((item) => item.status === "suspected");
      }

      return items;
    }, [activeItems, statusSort]);

    const handleClearStatusSort = useCallback(() => {
      setStatusSort(null);
    }, [setStatusSort]);

    if (!activeFile) return null;

    const filterLabel =
      statusSort === "confirmed_sign" ? t.signs : statusSort === "suspected" ? t.suspected : null;

    return (
      <div className="flex-1 flex flex-col min-h-0">
        {statusSort && (
          <div className="px-4 py-2 bg-primary/10 border-b border-primary/20 flex items-center justify-between text-body-sm text-primary font-medium">
            <span>{`${t.filter}: ${filterLabel} (${sortedItems.length})`}</span>
            <button
              onClick={handleClearStatusSort}
              className="text-xs text-primary underline hover:opacity-80 transition-opacity font-bold"
            >
              {t.reset}
            </button>
          </div>
        )}
        <SubtitleTable
          items={sortedItems}
          columnVisibility={columnVisibility}
          handleExport={handleExport}
          t={t}
        />
      </div>
    );
  }
);

SubtitleTableContainer.displayName = "SubtitleTableContainer";
