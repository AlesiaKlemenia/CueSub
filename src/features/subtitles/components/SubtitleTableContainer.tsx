import { StatusSort, SubtitleFile, SubtitleItem, ValidationRulesConfig } from "@types";
import { TranslationSchema } from "@utils/i18n";
import { Dispatch, FC, MouseEvent, SetStateAction, useMemo } from "react";

import { ColumnVisibility } from "./SubtitleTable/subtitleColumns";
import { SubtitleTable } from "./SubtitleTable/SubtitleTable";

export interface SubtitleTableContainerProps {
  activeFile: SubtitleFile | null;
  statusSort: StatusSort;
  onClearStatusSort?: () => void;
  selectedItemId: string | null;
  selectedItemIds: string[];
  anchorItemId: string | null;
  handleExport: () => void;
  handleClearAllTags: () => void;
  setSelectedItemId: (id: string | null) => void;
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>;
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
  t: TranslationSchema;
  onRowMouseDown: (item: SubtitleItem, e: MouseEvent) => void;
  onRowMouseEnter: (item: SubtitleItem) => void;
  onToggleStatus: (id: string, isShift?: boolean) => void;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
}

export const SubtitleTableContainer: FC<SubtitleTableContainerProps> = ({
  activeFile,
  statusSort,
  onClearStatusSort,
  selectedItemId,
  selectedItemIds,
  anchorItemId,
  handleExport,
  handleClearAllTags,
  setSelectedItemId,
  setSelectedItemIds,
  isAssFile,
  validationConfig,
  t,
  onRowMouseDown,
  onRowMouseEnter,
  onToggleStatus,
  onConfirmRow,
  onIgnoreRow,
}) => {
  const activeItems = activeFile?.items;

  // Compute column visibility flags once per file (keyed by activeFile.id)
  // to prevent expensive O(n * k) recomputations on every subtitle row edit
  const columnVisibility = useMemo<ColumnVisibility>(() => {
    const rawItems = activeFile?.items ?? [];
    const hasValue = (key: keyof SubtitleItem): boolean =>
      rawItems.some(
        (item) => item[key] !== undefined && item[key] !== null && String(item[key]).trim() !== ""
      );

    return {
      hasStartTime: hasValue("startTime"),
      hasEndTime: hasValue("endTime"),
      hasStyle: hasValue("style"),
      hasActor: hasValue("actor"),
      hasEffect: hasValue("effect"),
      hasContent: hasValue("content"),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile?.id]);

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

  if (!activeFile) return null;

  const filterLabel =
    statusSort === "confirmed_sign" ? t.signs : statusSort === "suspected" ? t.suspected : null;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {statusSort && (
        <div className="px-4 py-2 bg-primary/10 border-b border-primary/20 flex items-center justify-between text-body-sm text-primary font-medium">
          <span>{`${t.filter}: ${filterLabel} (${sortedItems.length})`}</span>
          {onClearStatusSort && (
            <button
              onClick={onClearStatusSort}
              className="text-xs text-primary underline hover:opacity-80 transition-opacity font-bold"
            >
              {t.reset}
            </button>
          )}
        </div>
      )}
      <SubtitleTable
        items={sortedItems}
        activeId={selectedItemId}
        selectedIds={selectedItemIds}
        anchorItemId={anchorItemId}
        handleExport={handleExport}
        handleClearAllTags={handleClearAllTags}
        setSelectedItemId={setSelectedItemId}
        setSelectedItemIds={setSelectedItemIds}
        onRowMouseDown={onRowMouseDown}
        onRowMouseEnter={onRowMouseEnter}
        onToggleStatus={onToggleStatus}
        onConfirmRow={onConfirmRow}
        onIgnoreRow={onIgnoreRow}
        columnVisibility={columnVisibility}
        isAssFile={isAssFile}
        validationConfig={validationConfig}
        t={t}
      />
    </div>
  );
};
