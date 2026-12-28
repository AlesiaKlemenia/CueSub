import { SubtitleItem } from "@types";
import { TranslationSchema } from "@utils/i18n";
import { FC, memo } from "react";

interface TableCheckboxCellProps {
  item: SubtitleItem;
  onToggleStatus: (id: string, isShift?: boolean) => void;
  t: TranslationSchema;
}

export const TableCheckboxCell: FC<TableCheckboxCellProps> = memo(({ item, onToggleStatus, t }) => {
  const isChecked = item.status === "confirmed_sign";
  return (
    <input
      type="checkbox"
      checked={isChecked}
      onChange={() => {}}
      onMouseDown={(e) => {
        e.stopPropagation();
      }}
      onClick={(e) => {
        e.stopPropagation();
        onToggleStatus(item.id, e.shiftKey);
      }}
      aria-label={t.toggleSignStatus}
      className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-0 cursor-pointer h-4 w-4"
    />
  );
});

TableCheckboxCell.displayName = "TableCheckboxCell";
