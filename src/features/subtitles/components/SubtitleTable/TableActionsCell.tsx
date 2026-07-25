import { AlertTriangle, CheckCircle, EyeOff, XCircle } from "lucide-react";
import React from "react";

import { SubtitleItem, ValidationRulesConfig } from "../../../../types";
import { calculateStatus, getValidationReasons } from "../../../../utils/validation";

interface TableActionsCellProps {
  item: SubtitleItem;
  validationConfig: ValidationRulesConfig;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
}

export const TableActionsCell: React.FC<TableActionsCellProps> = React.memo(
  ({ item, validationConfig, onConfirmRow, onIgnoreRow }) => {
    const effectiveStatus = calculateStatus(item, validationConfig);

    if (effectiveStatus === "suspected") {
      const reasons = getValidationReasons(item, validationConfig);
      return (
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onConfirmRow(item.id);
            }}
            className="p-1 hover:bg-surface-container-highest text-error hover:text-error/80 transition-colors rounded"
            title="Подтвердить надпись / Confirm Sign"
          >
            <CheckCircle size={15} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onIgnoreRow(item.id);
            }}
            className="p-1 hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface transition-colors rounded"
            title="Игнорировать / Ignore Warning"
          >
            <EyeOff size={15} />
          </button>
          <div
            className="p-1 text-tertiary cursor-help"
            title={reasons.length > 0 ? reasons.join("\n") : "Проверьте оформление или синтаксис"}
          >
            <AlertTriangle size={15} />
          </div>
        </div>
      );
    }

    if (effectiveStatus === "confirmed_sign") {
      return (
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onConfirmRow(item.id);
            }}
            className="p-1 hover:bg-surface-container-highest text-error hover:text-error/80 transition-colors rounded"
            title="Снять отметку надписи"
          >
            <XCircle size={15} />
          </button>
          <span className="text-[11px] font-bold text-error uppercase">Sign</span>
        </div>
      );
    }

    return null;
  }
);

TableActionsCell.displayName = "TableActionsCell";
