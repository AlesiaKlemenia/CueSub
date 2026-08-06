import { SubtitleItem, ValidationRulesConfig } from "@types";
import { TranslationSchema } from "@utils/i18n";
import { calculateStatus, getValidationReasons } from "@utils/validation";
import { AlertTriangle, CheckCircle, EyeOff, XCircle } from "lucide-react";
import { FC, memo } from "react";

interface TableActionsCellProps {
  item: SubtitleItem;
  validationConfig: ValidationRulesConfig;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
  t: TranslationSchema;
}

export const TableActionsCell: FC<TableActionsCellProps> = memo(
  ({ item, validationConfig, onConfirmRow, onIgnoreRow, t }) => {
    const effectiveStatus = calculateStatus(item, validationConfig);

    if (effectiveStatus === "suspected") {
      const reasons = getValidationReasons(item, validationConfig, t);
      return (
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onConfirmRow(item.id);
            }}
            className="p-1 hover:bg-surface-container-highest text-error hover:text-error/80 transition-colors rounded"
            title={t.confirmSignTooltip}
          >
            <CheckCircle size={15} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onIgnoreRow(item.id);
            }}
            className="p-1 hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface transition-colors rounded"
            title={t.ignoreWarningTooltip}
          >
            <EyeOff size={15} />
          </button>
          <div
            className="p-1 text-tertiary cursor-help"
            title={reasons.length > 0 ? reasons.join("\n") : t.defaultValidationCheckTooltip}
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
            title={t.unmarkSignTooltip}
          >
            <XCircle size={15} />
          </button>
          <span className="text-[11px] font-bold text-error uppercase">{t.signText}</span>
        </div>
      );
    }

    return null;
  }
);

TableActionsCell.displayName = "TableActionsCell";
