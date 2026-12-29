import { type ColumnDef } from "@tanstack/react-table";
import { type SubtitleItem, type ValidationRulesConfig } from "@types";
import { type TranslationSchema } from "@utils/i18n";

import { TableActionsCell } from "./TableActionsCell";
import { TableCheckboxCell } from "./TableCheckboxCell";

export interface ColumnVisibility {
  hasStartTime: boolean;
  hasEndTime: boolean;
  hasStyle: boolean;
  hasActor: boolean;
  hasEffect: boolean;
  hasContent: boolean;
}

const hasValue = (value: unknown): boolean =>
  value !== undefined && value !== null && String(value).trim() !== "";

/**
 * Computes all column visibility flags in a single pass over the items.
 */
export function computeColumnVisibility(items: readonly SubtitleItem[]): ColumnVisibility {
  const visibility: ColumnVisibility = {
    hasStartTime: false,
    hasEndTime: false,
    hasStyle: false,
    hasActor: false,
    hasEffect: false,
    hasContent: false,
  };

  for (const item of items) {
    if (!visibility.hasStartTime && hasValue(item.startTime)) visibility.hasStartTime = true;
    if (!visibility.hasEndTime && hasValue(item.endTime)) visibility.hasEndTime = true;
    if (!visibility.hasStyle && hasValue(item.style)) visibility.hasStyle = true;
    if (!visibility.hasActor && hasValue(item.actor)) visibility.hasActor = true;
    if (!visibility.hasEffect && hasValue(item.effect)) visibility.hasEffect = true;
    if (!visibility.hasContent && hasValue(item.content)) visibility.hasContent = true;
    if (
      visibility.hasStartTime &&
      visibility.hasEndTime &&
      visibility.hasStyle &&
      visibility.hasActor &&
      visibility.hasEffect &&
      visibility.hasContent
    ) {
      break;
    }
  }

  return visibility;
}

interface BuildColumnsParams {
  columnVisibility: ColumnVisibility;
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
  t: TranslationSchema;
  onToggleStatus: (id: string, isShift?: boolean) => void;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
}

export function buildSubtitleColumns({
  columnVisibility,
  isAssFile,
  validationConfig,
  t,
  onToggleStatus,
  onConfirmRow,
  onIgnoreRow,
}: BuildColumnsParams): ColumnDef<SubtitleItem>[] {
  const cols: ColumnDef<SubtitleItem>[] = [];

  cols.push({
    id: "select",
    header: "",
    size: 40,
    minSize: 40,
    maxSize: 40,
    enableResizing: false,
    cell: ({ row }) => (
      <TableCheckboxCell item={row.original} onToggleStatus={onToggleStatus} t={t} />
    ),
  });

  if (columnVisibility.hasStartTime) {
    cols.push({
      accessorKey: "startTime",
      header: t.startTime,
      size: 100,
      minSize: 80,
      cell: ({ getValue }) => (
        <span className="font-mono-sm text-mono-sm">{getValue<string>()}</span>
      ),
    });
  }

  if (columnVisibility.hasEndTime) {
    cols.push({
      accessorKey: "endTime",
      header: t.endTime,
      size: 100,
      minSize: 80,
      cell: ({ getValue }) => (
        <span className="font-mono-sm text-mono-sm">{getValue<string>()}</span>
      ),
    });
  }

  if (isAssFile) {
    if (columnVisibility.hasStyle) {
      cols.push({
        accessorKey: "style",
        header: t.style,
        size: 120,
        minSize: 80,
        cell: ({ getValue }) => (
          <span className="font-mono-sm text-mono-sm opacity-75">{getValue<string>()}</span>
        ),
      });
    }
    if (columnVisibility.hasActor) {
      cols.push({
        accessorKey: "actor",
        header: t.actor,
        size: 120,
        minSize: 80,
        cell: ({ getValue }) => (
          <span className="font-body-sm text-body-sm">{getValue<string>()}</span>
        ),
      });
    }
    if (columnVisibility.hasEffect) {
      cols.push({
        accessorKey: "effect",
        header: t.effect,
        size: 100,
        minSize: 80,
        cell: ({ getValue }) => (
          <span className="font-mono-sm text-mono-sm opacity-75">{getValue<string>()}</span>
        ),
      });
    }
  }

  if (columnVisibility.hasContent) {
    cols.push({
      accessorKey: "content",
      header: t.content,
      size: 500,
      minSize: 150,
      // Cell renderer intentionally omitted — VirtualTableRow handles content rendering directly
    });
  }

  cols.push({
    id: "actions",
    header: "",
    size: 110,
    minSize: 110,
    maxSize: 110,
    enableResizing: false,
    cell: ({ row }) => (
      <TableActionsCell
        item={row.original}
        validationConfig={validationConfig}
        onConfirmRow={onConfirmRow}
        onIgnoreRow={onIgnoreRow}
        t={t}
      />
    ),
  });

  return cols;
}
