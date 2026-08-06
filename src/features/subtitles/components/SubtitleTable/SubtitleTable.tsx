import { useSubtitleHotkeys } from "@features/subtitles/hooks/useSubtitleHotkeys";
import {
  Cell,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  Row,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { SubtitleItem, ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";
import { Search } from "lucide-react";
import {
  Dispatch,
  FC,
  memo,
  MouseEvent,
  SetStateAction,
  useEffect,
  useMemo,
  useState,
} from "react";

import { buildSubtitleColumns } from "./subtitleColumns";

interface SubtitleTableProps {
  items: SubtitleItem[];
  activeId: string | null;
  selectedIds: string[];
  anchorItemId: string | null;
  handleExport: () => void;
  handleClearAllTags: () => void;
  setSelectedItemId: (id: string | null) => void;
  setSelectedItemIds: Dispatch<SetStateAction<string[]>>;
  onRowMouseDown: (item: SubtitleItem, e: MouseEvent, visibleItems?: SubtitleItem[]) => void;
  onRowMouseEnter: (item: SubtitleItem, visibleItems?: SubtitleItem[]) => void;
  onToggleStatus: (id: string, isShift?: boolean) => void;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
  t: (typeof translations)["ru"];
}

const MemoizedTableRow = memo(
  ({ row, isSelected }: { row: Row<SubtitleItem>; isSelected: boolean }) => {
    const item = row.original;
    let rowClass = "group transition-colors duration-150 cursor-pointer ";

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
        rowClass += "bg-orange-500/10 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 ";
      } else {
        rowClass += "text-on-background ";
      }
    }

    return (
      <tr data-id={item.id} className={rowClass} style={{ scrollMarginTop: "40px" }}>
        {row.getVisibleCells().map((cell: Cell<SubtitleItem, unknown>, cellIndex: number) => {
          const isFluid = cell.column.id === "content";
          const isSelectCol = cell.column.id === "select";
          let cellClass = "py-2 align-middle ";

          if (isSelectCol) {
            cellClass += "px-2 text-center overflow-visible ";
          } else if (isFluid) {
            cellClass += "px-cell-padding-x overflow-hidden ";
          } else {
            cellClass += "px-cell-padding-x overflow-hidden text-ellipsis whitespace-nowrap ";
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
  }
);

MemoizedTableRow.displayName = "MemoizedTableRow";

export const SubtitleTable: FC<SubtitleTableProps> = ({
  items,
  activeId,
  selectedIds,
  anchorItemId,
  handleExport,
  handleClearAllTags,
  setSelectedItemId,
  setSelectedItemIds,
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

  useEffect(() => {
    if (!activeId) return;
    const rowEl = document.querySelector(`tr[data-id="${activeId}"]`);
    if (rowEl) {
      rowEl.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [activeId]);

  const columns = useMemo(
    () =>
      buildSubtitleColumns({
        items,
        isAssFile,
        validationConfig,
        t,
        onToggleStatus,
        onConfirmRow,
        onIgnoreRow,
      }),
    [items, isAssFile, validationConfig, t, onToggleStatus, onConfirmRow, onIgnoreRow]
  );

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

  const visibleItems = useMemo(() => table.getRowModel().rows.map((row) => row.original), [table]);

  useSubtitleHotkeys({
    itemsList: visibleItems,
    selectedItemId: activeId,
    anchorItemId,
    handleExport,
    handleClearAllTags,
    handleToggleStatus: onToggleStatus,
    setSelectedItemId,
    setSelectedItemIds,
  });

  const handleTbodyMouseDown = (e: MouseEvent<HTMLTableSectionElement>): void => {
    const tr = (e.target as HTMLElement).closest("tr[data-id]");
    if (!tr) return;
    const id = tr.getAttribute("data-id");
    const item = visibleItems.find((i) => i.id === id);
    if (item) onRowMouseDown(item, e, visibleItems);
  };

  const handleTbodyMouseOver = (e: MouseEvent<HTMLTableSectionElement>): void => {
    const tr = (e.target as HTMLElement).closest("tr[data-id]");
    if (!tr) return;
    const id = tr.getAttribute("data-id");
    const item = visibleItems.find((i) => i.id === id);
    if (item) onRowMouseEnter(item, visibleItems);
  };

  return (
    <section className="flex-1 flex flex-col min-h-0 bg-surface text-on-surface">
      <div className="p-3 border-b border-outline-variant/30 bg-surface-container-lowest flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant opacity-50 pointer-events-none"
          />
          <input
            type="text"
            value={globalFilter ?? ""}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-surface-container-high border border-outline-variant/40 rounded-lg pl-9 pr-4 py-1.5 text-body-md font-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-surface-container-high z-10 border-b border-outline-variant/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const isFluid = header.column.id === "content";
                  const isSelectCol = header.column.id === "select";
                  let headerClass =
                    "py-2 font-mono-sm text-mono-sm uppercase tracking-wider text-on-surface-variant font-semibold select-none ";

                  if (isSelectCol) {
                    headerClass += "px-2 text-center ";
                  } else {
                    headerClass += "px-cell-padding-x ";
                  }

                  return (
                    <th
                      key={header.id}
                      style={{
                        width: isFluid ? "auto" : header.getSize(),
                        minWidth: header.getSize(),
                      }}
                      className={headerClass}
                    >
                      {header.isPlaceholder ? null : (
                        <div className="relative flex items-center justify-between w-full">
                          <div
                            className={
                              header.column.getCanSort()
                                ? "cursor-pointer select-none flex items-center gap-1"
                                : ""
                            }
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {{
                              asc: " 🔼",
                              desc: " 🔽",
                            }[header.column.getIsSorted() as string] ?? null}
                          </div>
                          {header.column.getCanResize() && (
                            <div
                              onMouseDown={header.getResizeHandler()}
                              onTouchStart={header.getResizeHandler()}
                              className={`cursor-col-resize w-1 h-full absolute right-0 top-0 select-none touch-none ${
                                header.column.getIsResizing() ? "bg-primary" : ""
                              }`}
                            />
                          )}
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody
            className="divide-y divide-outline-variant/20"
            onMouseDown={handleTbodyMouseDown}
            onMouseOver={handleTbodyMouseOver}
          >
            {table.getRowModel().rows.map((row) => (
              <MemoizedTableRow
                key={row.id}
                row={row}
                isSelected={selectedIds.includes(row.original.id)}
              />
            ))}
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
