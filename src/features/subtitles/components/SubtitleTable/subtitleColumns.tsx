import { ColumnDef } from "@tanstack/react-table";

import { SubtitleItem, ValidationRulesConfig } from "../../../../types";
import { translations } from "../../../../utils/i18n";
import { TableActionsCell } from "./TableActionsCell";
import { TableCheckboxCell } from "./TableCheckboxCell";

interface BuildColumnsParams {
  items: SubtitleItem[];
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
  t: typeof translations.ru;
  onToggleStatus: (id: string, isShift?: boolean) => void;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
}

export function buildSubtitleColumns({
  items,
  isAssFile,
  validationConfig,
  t,
  onToggleStatus,
  onConfirmRow,
  onIgnoreRow,
}: BuildColumnsParams): ColumnDef<SubtitleItem>[] {
  const cols: ColumnDef<SubtitleItem>[] = [];

  const hasValue = (key: keyof SubtitleItem): boolean => {
    return items.some(
      (item) => item[key] !== undefined && item[key] !== null && String(item[key]).trim() !== ""
    );
  };

  cols.push({
    id: "select",
    header: "",
    size: 40,
    minSize: 40,
    maxSize: 40,
    enableResizing: false,
    cell: ({ row }) => <TableCheckboxCell item={row.original} onToggleStatus={onToggleStatus} />,
  });

  if (hasValue("startTime")) {
    cols.push({
      accessorKey: "startTime",
      header: t.startTime,
      size: 100,
      minSize: 80,
      cell: ({ getValue }) => (
        <span className="font-mono-sm text-mono-sm">{getValue() as string}</span>
      ),
    });
  }

  if (hasValue("endTime")) {
    cols.push({
      accessorKey: "endTime",
      header: t.endTime,
      size: 100,
      minSize: 80,
      cell: ({ getValue }) => (
        <span className="font-mono-sm text-mono-sm">{getValue() as string}</span>
      ),
    });
  }

  if (isAssFile) {
    if (hasValue("style")) {
      cols.push({
        accessorKey: "style",
        header: t.style,
        size: 120,
        minSize: 80,
        cell: ({ getValue }) => (
          <span className="font-mono-sm text-mono-sm opacity-75">{getValue() as string}</span>
        ),
      });
    }
    if (hasValue("actor")) {
      cols.push({
        accessorKey: "actor",
        header: t.actor,
        size: 120,
        minSize: 80,
        cell: ({ getValue }) => (
          <span className="font-body-sm text-body-sm">{getValue() as string}</span>
        ),
      });
    }
    if (hasValue("effect")) {
      cols.push({
        accessorKey: "effect",
        header: t.effect,
        size: 100,
        minSize: 80,
        cell: ({ getValue }) => (
          <span className="font-mono-sm text-mono-sm opacity-75">{getValue() as string}</span>
        ),
      });
    }
  }

  if (hasValue("content")) {
    cols.push({
      accessorKey: "content",
      header: t.content,
      size: 500,
      minSize: 150,
      cell: ({ getValue }) => (
        <span className="font-body-md text-body-md whitespace-pre-wrap">
          {getValue() as string}
        </span>
      ),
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
      />
    ),
  });

  return cols;
}
