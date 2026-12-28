import { type SubtitleItem } from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { type ChangeEvent, type FC, memo, type MouseEvent as ReactMouseEvent, useRef } from "react";

interface TableCheckboxCellProps {
  item: SubtitleItem;
  onToggleStatus: (id: string, isShift?: boolean) => void;
  t: TranslationSchema;
}

export const TableCheckboxCell: FC<TableCheckboxCellProps> = memo(({ item, onToggleStatus, t }) => {
  const isChecked = item.status === "confirmed_sign";
  const shiftKeyRef = useRef(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    e.stopPropagation();
    const nativeEvent = e.nativeEvent as MouseEvent;
    const isShift =
      typeof nativeEvent.shiftKey === "boolean" ? nativeEvent.shiftKey : shiftKeyRef.current;
    shiftKeyRef.current = false;
    onToggleStatus(item.id, isShift);
  };

  return (
    <input
      type="checkbox"
      checked={isChecked}
      onChange={handleChange}
      onMouseDown={(e: ReactMouseEvent<HTMLInputElement>) => {
        e.stopPropagation();
        shiftKeyRef.current = e.shiftKey;
      }}
      onClick={(e: ReactMouseEvent<HTMLInputElement>) => {
        e.stopPropagation();
        shiftKeyRef.current = e.shiftKey;
      }}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Spacebar") {
          shiftKeyRef.current = e.shiftKey;
        }
      }}
      aria-label={t.toggleSignStatus}
      className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 cursor-pointer h-4 w-4"
    />
  );
});

TableCheckboxCell.displayName = "TableCheckboxCell";
