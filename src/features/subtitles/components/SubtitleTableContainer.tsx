import { SubtitleFile, SubtitleItem, ValidationRulesConfig } from "@types";
import { TranslationSchema } from "@utils/i18n";
import { Dispatch, FC, MouseEvent, SetStateAction, useMemo } from "react";

import { SubtitleTable } from "./SubtitleTable/SubtitleTable";

export interface SubtitleTableContainerProps {
  activeFile: SubtitleFile | null;
  statusSort: "confirmed_sign" | "suspected" | null;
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
  const sortedItems = useMemo(() => {
    if (!activeFile) return [];
    const items = [...activeFile.items];

    if (statusSort === "confirmed_sign") {
      return items.filter((item) => item.status === "confirmed_sign");
    }
    if (statusSort === "suspected") {
      return items.filter((item) => item.status === "suspected");
    }

    return items;
  }, [activeFile, statusSort]);

  if (!activeFile) return null;

  return (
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
      isAssFile={isAssFile}
      validationConfig={validationConfig}
      t={t}
    />
  );
};
