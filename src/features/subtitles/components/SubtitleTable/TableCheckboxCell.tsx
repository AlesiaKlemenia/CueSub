import React from "react";

import { SubtitleItem } from "../../../../types";

interface TableCheckboxCellProps {
  item: SubtitleItem;
  onToggleStatus: (id: string, isShift?: boolean) => void;
}

export const TableCheckboxCell: React.FC<TableCheckboxCellProps> = React.memo(
  ({ item, onToggleStatus }) => {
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
        className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-0 cursor-pointer h-4 w-4"
      />
    );
  }
);

TableCheckboxCell.displayName = "TableCheckboxCell";
