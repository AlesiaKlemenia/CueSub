import { type SubtitleItem, type ValidationRulesConfig } from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { getValidationReasons } from "@utils/validation";
import { AlertTriangle, CheckCircle, EyeOff, XCircle } from "lucide-react";
import { type FC, memo } from "react";

interface TableActionsCellProps {
  item: SubtitleItem;
  validationConfig: ValidationRulesConfig;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
  t: TranslationSchema;
}

export const TableActionsCell: FC<TableActionsCellProps> = memo(
  ({ item, validationConfig, onConfirmRow, onIgnoreRow, t }) => {
    // Use the pre-computed status from state instead of recalculating on every render
    const effectiveStatus = item.status;

    if (effectiveStatus === "suspected") {
      const reasons = getValidationReasons(item, validationConfig, t);
      const reasonsText = reasons.length > 0 ? reasons.join("\n") : t.defaultValidationCheckTooltip;
      return (
        <div className="flex items-center gap-1">
          <button
            onMouseDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onConfirmRow(item.id);
            }}
            className="p-1 hover:bg-surface-container-highest text-error hover:text-error/80 transition-colors rounded"
            title={t.confirmSignTooltip}
            aria-label={t.confirmSignTooltip}
          >
            <CheckCircle size={15} />
          </button>
          <button
            onMouseDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onIgnoreRow(item.id);
            }}
            className="p-1 hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface transition-colors rounded"
            title={t.ignoreWarningTooltip}
            aria-label={t.ignoreWarningTooltip}
          >
            <EyeOff size={15} />
          </button>
          <span
            role="img"
            tabIndex={0}
            aria-label={reasonsText}
            title={reasonsText}
            className="p-1 text-tertiary cursor-help rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <AlertTriangle size={15} aria-hidden="true" />
          </span>
        </div>
      );
    }

    if (effectiveStatus === "confirmed_sign") {
      return (
        <div className="flex items-center gap-1">
          <button
            onMouseDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onConfirmRow(item.id);
            }}
            className="p-1 hover:bg-surface-container-highest text-error hover:text-error/80 transition-colors rounded"
            title={t.unmarkSignTooltip}
            aria-label={t.unmarkSignTooltip}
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
