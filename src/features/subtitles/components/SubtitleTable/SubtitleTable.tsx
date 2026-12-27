import { ESTIMATED_ROW_HEIGHT, OVERSCAN_COUNT, SEARCH_DEBOUNCE_MS } from "@constants";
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
import { useVirtualizer } from "@tanstack/react-virtual";
import { SubtitleItem, ValidationRulesConfig } from "@types";
import { TranslationSchema } from "@utils/i18n";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import {
  Dispatch,
  FC,
  memo,
  MouseEvent,
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { buildSubtitleColumns, ColumnVisibility } from "./subtitleColumns";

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
  columnVisibility?: ColumnVisibility;
  isAssFile: boolean;
  validationConfig: ValidationRulesConfig;
  t: TranslationSchema;
}

interface MemoizedTableRowProps {
  itemId: string;
  itemStatus: string;
  isSelected: boolean;
  cells: Cell<SubtitleItem, unknown>[];
  style: React.CSSProperties;
  virtualRowIndex: number;
  measureRef: (node: Element | null) => void;
}

const MemoizedTableRow = memo(
  ({
    itemId,
    itemStatus,
    isSelected,
    cells,
    style,
    virtualRowIndex,
    measureRef,
  }: MemoizedTableRowProps) => {
    let rowClass =
      "group transition-colors duration-150 cursor-pointer flex w-full min-w-full items-stretch border-b border-outline-variant/20 ";

    if (isSelected) {
      if (itemStatus === "confirmed_sign") {
        rowClass += "selected-row-confirmed ";
      } else if (itemStatus === "suspected") {
        rowClass += "selected-row-suspected ";
      } else {
        rowClass += "selected-row ";
      }
    } else {
      if (itemStatus === "confirmed_sign") {
        rowClass +=
          "bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-500/20 ";
      } else if (itemStatus === "suspected") {
        rowClass +=
          "bg-orange-500/10 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 hover:bg-orange-500/20 ";
      } else if (itemStatus === "ignored") {
        rowClass +=
          "bg-surface-container/70 text-on-surface-variant hover:bg-surface-container-high ";
      } else {
        rowClass += "text-on-background hover:bg-surface-container-high ";
      }
    }

    return (
      <tr
        ref={measureRef}
        data-index={virtualRowIndex}
        data-id={itemId}
        className={rowClass}
        style={{ ...style, scrollMarginTop: "40px" }}
      >
        {cells.map((cell: Cell<SubtitleItem, unknown>, cellIndex: number) => {
          const isFluid = cell.column.id === "content";
          const isSelectCol = cell.column.id === "select";
          let cellClass = "py-2 align-middle flex items-center min-h-[40px] ";

          if (isSelectCol) {
            cellClass += "px-2 justify-center flex-none ";
          } else if (isFluid) {
            cellClass += "px-cell-padding-x flex-1 min-w-0 overflow-hidden break-words ";
          } else {
            cellClass +=
              "px-cell-padding-x flex-none overflow-hidden text-ellipsis whitespace-nowrap ";
          }

          if (cellIndex === 0) {
            if (isSelected) {
              cellClass += "shadow-[inset_4px_0_0_0_var(--color-primary)] ";
            } else if (itemStatus === "confirmed_sign") {
              cellClass += "shadow-[inset_4px_0_0_0_var(--color-sign-indicator)] ";
            } else if (itemStatus === "suspected") {
              cellClass += "shadow-[inset_4px_0_0_0_var(--color-suspected-indicator)] ";
            }
          }

          return (
            <td
              key={cell.id}
              style={{
                width: isFluid ? undefined : cell.column.getSize(),
                minWidth: isFluid ? 150 : cell.column.getSize(),
              }}
              className={cellClass}
            >
              {cell.column.id === "content" ? (
                <span className="font-body-md text-body-md whitespace-pre-wrap break-words w-full">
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
  columnVisibility: columnVisibilityProp,
  isAssFile,
  validationConfig,
  t,
}) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [debouncedFilter, setDebouncedFilter] = useState("");

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilter(globalFilter);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [globalFilter]);

  // Scroll to active row — only if not already visible
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeId || !scrollContainerRef.current) return;
    const rowEl = scrollContainerRef.current.querySelector(`tr[data-id="${activeId}"]`);
    if (!rowEl) return;

    const container = scrollContainerRef.current;
    const containerRect = container.getBoundingClientRect();
    const rowRect = rowEl.getBoundingClientRect();

    // Only scroll if the row is not fully visible
    const isVisible =
      rowRect.top >= containerRect.top + 40 && rowRect.bottom <= containerRect.bottom;
    if (!isVisible) {
      rowEl.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [activeId]);

  // Use the stable columnVisibility computed at the container level (keyed by file ID)
  // or fallback to computing it if not provided (e.g. in isolated tests)
  const resolvedColumnVisibility = useMemo<ColumnVisibility>(() => {
    if (columnVisibilityProp) {
      return columnVisibilityProp;
    }
    const hasValue = (key: keyof SubtitleItem): boolean =>
      items.some(
        (item) => item[key] !== undefined && item[key] !== null && String(item[key]).trim() !== ""
      );
    return {
      hasStartTime: hasValue("startTime"),
      hasEndTime: hasValue("endTime"),
      hasStyle: hasValue("style"),
      hasActor: hasValue("actor"),
      hasEffect: hasValue("effect"),
      hasContent: hasValue("content"),
    };
  }, [columnVisibilityProp, items]);

  const columns = useMemo(
    () =>
      buildSubtitleColumns({
        columnVisibility: resolvedColumnVisibility,
        isAssFile,
        validationConfig,
        t,
        onToggleStatus,
        onConfirmRow,
        onIgnoreRow,
      }),
    [
      resolvedColumnVisibility,
      isAssFile,
      validationConfig,
      t,
      onToggleStatus,
      onConfirmRow,
      onIgnoreRow,
    ]
  );

  const table = useReactTable({
    data: items,
    columns,
    state: {
      sorting,
      globalFilter: debouncedFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setDebouncedFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const rows = table.getRowModel().rows;

  const visibleItems = useMemo(() => rows.map((row) => row.original), [rows]);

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

  const handleTbodyMouseDown = useCallback(
    (e: MouseEvent<HTMLTableSectionElement>): void => {
      const tr = (e.target as HTMLElement).closest("tr[data-id]");
      if (!tr) return;
      const id = tr.getAttribute("data-id");
      const item = visibleItems.find((i) => i.id === id);
      if (item) onRowMouseDown(item, e, visibleItems);
    },
    [visibleItems, onRowMouseDown]
  );

  const handleTbodyMouseOver = useCallback(
    (e: MouseEvent<HTMLTableSectionElement>): void => {
      const tr = (e.target as HTMLElement).closest("tr[data-id]");
      if (!tr) return;
      const id = tr.getAttribute("data-id");
      const item = visibleItems.find((i) => i.id === id);
      if (item) onRowMouseEnter(item, visibleItems);
    },
    [visibleItems, onRowMouseEnter]
  );

  // Virtual row rendering
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: OVERSCAN_COUNT,
  });

  const selectedIdsSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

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

      <div className="flex-1 overflow-auto" ref={scrollContainerRef}>
        <table className="w-full min-w-full text-left border-collapse">
          <thead className="sticky top-0 bg-surface-container-high z-10 border-b border-outline-variant/40 block w-full min-w-full">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="flex w-full min-w-full items-center">
                {headerGroup.headers.map((header) => {
                  const isFluid = header.column.id === "content";
                  const isSelectCol = header.column.id === "select";
                  let headerClass =
                    "py-2 font-mono-sm text-mono-sm uppercase tracking-wider text-on-surface-variant font-semibold select-none flex items-center ";

                  if (isSelectCol) {
                    headerClass += "px-2 justify-center flex-none ";
                  } else if (isFluid) {
                    headerClass += "px-cell-padding-x flex-1 min-w-0 ";
                  } else {
                    headerClass += "px-cell-padding-x flex-none ";
                  }

                  return (
                    <th
                      key={header.id}
                      style={{
                        width: isFluid ? undefined : header.getSize(),
                        minWidth: isFluid ? 150 : header.getSize(),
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
                            {header.column.getIsSorted() === "asc" && (
                              <ChevronUp size={12} className="text-primary inline-block shrink-0" />
                            )}
                            {header.column.getIsSorted() === "desc" && (
                              <ChevronDown
                                size={12}
                                className="text-primary inline-block shrink-0"
                              />
                            )}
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
            className="block w-full min-w-full relative divide-y divide-outline-variant/20"
            onMouseDown={handleTbodyMouseDown}
            onMouseOver={handleTbodyMouseOver}
            style={{ height: `${totalSize}px` }}
          >
            {virtualRows.length > 0 ? (
              virtualRows.map((virtualRow) => {
                const row: Row<SubtitleItem> = rows[virtualRow.index];
                return (
                  <MemoizedTableRow
                    key={row.id}
                    virtualRowIndex={virtualRow.index}
                    measureRef={rowVirtualizer.measureElement}
                    itemId={row.original.id}
                    itemStatus={row.original.status}
                    isSelected={selectedIdsSet.has(row.original.id)}
                    cells={row.getVisibleCells()}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  />
                );
              })
            ) : (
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
