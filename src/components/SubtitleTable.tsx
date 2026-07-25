import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { AlertTriangle, CheckCircle, EyeOff, Search, XCircle } from "lucide-react";
import React, { useMemo, useState } from "react";

import { SubtitleItem, ValidationRulesConfig } from "../types";
import { translations } from "../utils/i18n";
import { calculateStatus, getValidationReasons } from "../utils/validation";

interface SubtitleTableProps {
  items: SubtitleItem[];
  activeId: string | null;
  selectedIds: string[];
  onRowMouseDown: (item: SubtitleItem, e: React.MouseEvent) => void;
  onRowMouseEnter: (item: SubtitleItem) => void;
  onToggleStatus: (id: string, isShift?: boolean) => void;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
  t: (typeof translations)["ru"];
}

export const SubtitleTable: React.FC<SubtitleTableProps> = ({
  items,
  activeId,
  selectedIds,
  onRowMouseDown,
  onRowMouseEnter,
  onToggleStatus,
  onConfirmRow,
  onIgnoreRow,
  isAssFile,
  validationConfig,
  t,
}) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");

  React.useEffect(() => {
    if (!activeId) return;
    const rowEl = document.querySelector(`tr[data-id="${activeId}"]`);
    if (rowEl) {
      rowEl.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [activeId]);

  const columns = useMemo<ColumnDef<SubtitleItem>[]>(() => {
    const cols: ColumnDef<SubtitleItem>[] = [];

    // Helper to check if a column has any non-empty value in the dataset
    const hasValue = (key: keyof SubtitleItem): boolean => {
      return items.some(
        (item) => item[key] !== undefined && item[key] !== null && String(item[key]).trim() !== ""
      );
    };

    // Select column is always shown
    cols.push({
      id: "select",
      header: "",
      size: 40,
      minSize: 40,
      maxSize: 40,
      enableResizing: false,
      cell: ({ row }) => {
        const item = row.original;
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
      },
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

    // Actions column
    cols.push({
      id: "actions",
      header: "",
      size: 110,
      minSize: 110,
      maxSize: 110,
      enableResizing: false,
      cell: ({ row }) => {
        const item = row.original;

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
                title={
                  reasons.length > 0 ? reasons.join("\n") : "Проверьте оформление или синтаксис"
                }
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
      },
    });

    return cols;
  }, [items, isAssFile, onToggleStatus, onConfirmRow, onIgnoreRow, validationConfig, t]);

  const table = useReactTable({
    data: items,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <section className="flex-1 overflow-hidden flex flex-col bg-background">
      {/* Table Search & Toolbar */}
      <div className="p-3 border-b border-outline-variant bg-surface-container-low flex justify-between items-center select-none">
        <div className="relative w-full max-w-sm">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant opacity-60"
          />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-9 pr-4 py-1.5 bg-surface-container-lowest border border-outline-variant rounded font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Main Subtitle Table list */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <table
          className="w-full border-collapse text-left select-none"
          style={{ tableLayout: "fixed" }}
        >
          <thead className="sticky top-0 bg-surface-container-low z-20 border-b border-outline-variant">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const isFluid = header.column.id === "content";
                  const isSelectCol = header.column.id === "select";
                  return (
                    <th
                      key={header.id}
                      style={{
                        width: isFluid ? "auto" : header.getSize(),
                        minWidth: header.getSize(),
                        position: "relative",
                      }}
                      className={`py-2 font-label-caps text-label-caps text-on-surface-variant bg-surface-container-low group/header transition-colors ${
                        isSelectCol ? "px-2" : "px-cell-padding-x"
                      }`}
                    >
                      <div
                        className="flex items-center gap-1 cursor-pointer hover:text-primary transition-colors"
                        onClick={
                          header.column.getCanSort()
                            ? header.column.getToggleSortingHandler()
                            : undefined
                        }
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getIsSorted() === "asc" && " ▴"}
                        {header.column.getIsSorted() === "desc" && " ▾"}
                      </div>
                      {header.column.getCanResize() && (
                        <div
                          onMouseDown={(e) => {
                            header.getResizeHandler()(e);
                            e.stopPropagation();
                          }}
                          onTouchStart={(e) => {
                            header.getResizeHandler()(e);
                            e.stopPropagation();
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className={`absolute right-0 top-0 h-full w-1 cursor-col-resize select-none touch-none hover:bg-primary/50 transition-colors z-30 ${
                            header.column.getIsResizing()
                              ? "bg-primary w-2"
                              : "bg-outline-variant/30"
                          }`}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {table.getRowModel().rows.map((row) => {
              const item = row.original;
              const isSelected = selectedIds.includes(item.id);

              // Compute row class based on status and selection
              let rowClass =
                "hover:bg-surface-container-high transition-colors group cursor-pointer ";

              if (isSelected) {
                if (item.status === "confirmed_sign") {
                  rowClass += "selected-row-confirmed ";
                } else if (item.status === "suspected") {
                  rowClass += "selected-row-suspected ";
                } else {
                  rowClass += "selected-row ";
                }
              } else {
                if (item.status === "confirmed_sign") {
                  rowClass += "bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-400 ";
                } else if (item.status === "suspected") {
                  rowClass +=
                    "bg-orange-500/10 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 ";
                } else {
                  rowClass += "text-on-background ";
                }
              }

              return (
                <tr
                  key={row.id}
                  data-id={item.id}
                  className={rowClass}
                  style={{ scrollMarginTop: "40px" }}
                  onMouseDown={(e) => onRowMouseDown(item, e)}
                  onMouseEnter={() => onRowMouseEnter(item)}
                >
                  {row.getVisibleCells().map((cell, cellIndex) => {
                    const isFluid = cell.column.id === "content";

                    const isSelectCol = cell.column.id === "select";
                    let cellClass = "py-2 align-middle ";

                    if (isSelectCol) {
                      cellClass += "px-2 text-center overflow-visible ";
                    } else {
                      cellClass +=
                        "px-cell-padding-x overflow-hidden text-ellipsis whitespace-nowrap ";
                    }

                    if (cellIndex === 0) {
                      if (isSelected) {
                        cellClass += "shadow-[inset_4px_0_0_0_var(--color-primary)] ";
                      } else if (item.status === "confirmed_sign") {
                        cellClass += "shadow-[inset_4px_0_0_0_#ef4444] ";
                      } else if (item.status === "suspected") {
                        cellClass += "shadow-[inset_4px_0_0_0_#f97316] ";
                      }
                    }

                    return (
                      <td
                        key={cell.id}
                        style={{
                          width: isFluid ? "auto" : cell.column.getSize(),
                          minWidth: cell.column.getSize(),
                        }}
                        className={cellClass}
                      >
                        {cell.column.id === "content" ? (
                          <span className="font-body-md text-body-md whitespace-pre-wrap">
                            {cell.getValue() as string}
                          </span>
                        ) : (
                          flexRender(cell.column.columnDef.cell, cell.getContext())
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-12 text-center text-on-surface-variant opacity-60 font-body-md"
                >
                  {t.noMatchingEvents}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
