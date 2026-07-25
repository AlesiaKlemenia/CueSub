import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  AlertTriangle,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Search,
  XCircle,
} from "lucide-react";
import React, { useMemo, useState } from "react";

import { SubtitleItem, ValidationRulesConfig } from "../types";
import { calculateStatus, getValidationReasons } from "../utils/validation";

interface SubtitleTableProps {
  items: SubtitleItem[];
  selectedIds: string[];
  onSelectRow: (item: SubtitleItem, e?: React.MouseEvent) => void;
  onToggleStatus: (id: string, isShift?: boolean) => void;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
}

export const SubtitleTable: React.FC<SubtitleTableProps> = ({
  items,
  selectedIds,
  onSelectRow,
  onToggleStatus,
  onConfirmRow,
  onIgnoreRow,
  isAssFile,
  validationConfig,
}) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pageSize, setPageSize] = useState(100);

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
            onChange={() => {}} // Read-only warning bypass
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
        header: "Start",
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
        header: "End",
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
          header: "Style",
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
          header: "Actor",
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
          header: "Effect",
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
        header: "Content",
        size: 500,
        minSize: 150,
        cell: ({ getValue }) => (
          <span className="font-body-md text-body-md whitespace-pre-wrap">
            {getValue() as string}
          </span>
        ),
      });
    }

    cols.push(
      {
        id: "status-indicator",
        header: "",
        size: 40,
        minSize: 40,
        maxSize: 40,
        enableResizing: false,
        cell: ({ row }) => {
          const item = row.original;
          const reasons = getValidationReasons(item, validationConfig);
          const isManual =
            item.status === "confirmed_sign" &&
            calculateStatus(item, validationConfig) !== "confirmed_sign";
          const titleText = isManual
            ? "Подтверждено вручную"
            : reasons.length > 0
              ? `Правила: ${reasons.join(", ")}`
              : item.status === "confirmed_sign"
                ? "Надпись"
                : item.status === "suspected"
                  ? "Под вопросом"
                  : "Обычный субтитр";

          switch (item.status) {
            case "confirmed_sign":
              return (
                <span title={titleText}>
                  <XCircle size={16} className="text-error" />
                </span>
              );
            case "suspected":
              return (
                <span title={titleText}>
                  <AlertTriangle size={16} className="text-tertiary" />
                </span>
              );
            default:
              return (
                <span title={titleText}>
                  <CheckCircle size={16} className="text-emerald-500 opacity-20" />
                </span>
              );
          }
        },
      },
      {
        id: "row-actions",
        header: "",
        size: 80,
        minSize: 80,
        maxSize: 80,
        enableResizing: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div
              className={`flex gap-1 justify-end transition-opacity ${
                item.status === "suspected" ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
            >
              {item.status === "suspected" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onConfirmRow(item.id);
                  }}
                  className="p-1 hover:bg-surface-container-high rounded text-emerald-400"
                  title="Confirm Sign"
                >
                  <Check size={14} />
                </button>
              )}
              {(item.status === "suspected" || item.status === "confirmed_sign") && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onIgnoreRow(item.id);
                  }}
                  className="p-1 hover:bg-surface-container-high rounded text-on-surface-variant"
                  title="Dismiss/Ignore"
                >
                  <EyeOff size={14} />
                </button>
              )}
            </div>
          );
        },
      }
    );

    return cols;
  }, [isAssFile, items, onToggleStatus, validationConfig, onConfirmRow, onIgnoreRow]);

  const table = useReactTable({
    data: items,
    columns,
    columnResizeMode: "onChange",
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // Sync pageSize with state
  React.useEffect(() => {
    table.setPageSize(pageSize);
  }, [pageSize, table]);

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
            placeholder="Search all fields"
            className="w-full pl-9 pr-4 py-1.5 bg-surface-container-lowest border border-outline-variant rounded font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2 text-body-sm font-body-sm text-on-surface-variant">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="bg-surface-container-lowest border border-outline-variant rounded px-1.5 py-1 focus:outline-none"
          >
            {[50, 100, 200, 500].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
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
                  return (
                    <th
                      key={header.id}
                      style={{
                        width: isFluid ? "auto" : header.getSize(),
                        minWidth: header.getSize(),
                        position: "relative",
                      }}
                      className="px-cell-padding-x py-2 font-label-caps text-label-caps text-on-surface-variant group/header transition-colors"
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
                <tr key={row.id} className={rowClass} onClick={(e) => onSelectRow(item, e)}>
                  {row.getVisibleCells().map((cell, cellIndex) => {
                    const isFluid = cell.column.id === "content";

                    let cellClass =
                      "px-cell-padding-x py-2 align-middle overflow-hidden text-ellipsis whitespace-nowrap ";
                    if (cellIndex === 0) {
                      cellClass += "border-l-4 ";
                      if (isSelected) {
                        cellClass += "border-primary ";
                      } else if (item.status === "confirmed_sign") {
                        cellClass += "border-red-500 ";
                      } else if (item.status === "suspected") {
                        cellClass += "border-orange-500 ";
                      } else {
                        cellClass += "border-transparent ";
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
                  No subtitle events match search filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="p-3 border-t border-outline-variant bg-surface-container-low flex justify-between items-center select-none text-body-sm font-body-sm text-on-surface-variant">
        <div>
          Showing {table.getState().pagination.pageIndex * pageSize + 1} to{" "}
          {Math.min(
            (table.getState().pagination.pageIndex + 1) * pageSize,
            table.getFilteredRowModel().rows.length
          )}{" "}
          of {table.getFilteredRowModel().rows.length} lines
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="p-1.5 bg-surface-container-lowest border border-outline-variant rounded disabled:opacity-30 disabled:cursor-not-allowed hover:bg-surface-container-high transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="p-1.5 bg-surface-container-lowest border border-outline-variant rounded disabled:opacity-30 disabled:cursor-not-allowed hover:bg-surface-container-high transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
};
