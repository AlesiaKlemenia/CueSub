import {
  ESTIMATED_ROW_HEIGHT,
  OVERSCAN_COUNT,
  SEARCH_DEBOUNCE_MS,
  TABLE_SCROLL_MARGIN_TOP,
} from "@constants";
import { useSubtitleActions } from "@features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { useSubtitleSelection } from "@features/subtitles/context/SubtitleSelectionContext";
import { useSelectAllVisibleRows } from "@features/subtitles/hooks/useSelectAllVisibleRows";
import { useSubtitleHotkeys } from "@features/subtitles/hooks/useSubtitleHotkeys";
import {
  type Cell,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type Row,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { type SubtitleItem } from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import {
  type CSSProperties,
  type FC,
  type JSX,
  memo,
  type MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { buildSubtitleColumns, type ColumnVisibility } from "./subtitleColumns";

interface SubtitleTableProps {
  items: SubtitleItem[];
  columnVisibility: ColumnVisibility;
  handleExport: () => void;
  t: TranslationSchema;
}

interface VirtualTableRowProps {
  itemId: string;
  itemStatus: string;
  isSelected: boolean;
  cells: Cell<SubtitleItem, unknown>[];
  style: CSSProperties;
  virtualRowIndex: number;
  measureRef: (node: Element | null) => void;
}

/**
 * Intentionally not wrapped in `memo`: `cells`, `style` and `measureRef` are recreated
 * on every table render, so memoization would never bail out. The virtualizer already
 * limits the number of mounted rows.
 */
const VirtualTableRow = ({
  itemId,
  itemStatus,
  isSelected,
  cells,
  style,
  virtualRowIndex,
  measureRef,
}: VirtualTableRowProps): JSX.Element => {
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
      aria-selected={isSelected}
      className={rowClass}
      style={{ ...style, scrollMarginTop: TABLE_SCROLL_MARGIN_TOP }}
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
};

const getVisibleRowItem = (
  target: EventTarget,
  visibleItems: SubtitleItem[]
): SubtitleItem | undefined => {
  const tr = (target as HTMLElement).closest<HTMLTableRowElement>("tr[data-index]");
  if (!tr) return undefined;
  const index = Number(tr.dataset.index);
  return Number.isInteger(index) ? visibleItems[index] : undefined;
};

export const SubtitleTable: FC<SubtitleTableProps> = memo(
  ({ items, columnVisibility, handleExport, t }) => {
    const { activeFileId, isAssFile } = useSubtitleData();
    const {
      selectedItemId: activeId,
      selectedItemIds: selectedIds,
      anchorItemId,
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId,
      handleRowMouseDown: onRowMouseDown,
      handleRowMouseEnter: onRowMouseEnter,
    } = useSubtitleSelection();
    const {
      handleToggleStatus: onToggleStatus,
      handleConfirmRow: onConfirmRow,
      handleIgnoreRow: onIgnoreRow,
      handleClearTags: handleClearAllTags,
    } = useSubtitleActions();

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

    // Search from one file must not apply to another file
    useEffect(() => {
      setGlobalFilter("");
      setDebouncedFilter("");
    }, [activeFileId]);

    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const visibleItemsRef = useRef<SubtitleItem[]>([]);

    // Column cells receive visible rows so Shift-toggle ranges always use the visible order
    const handleToggleStatusForColumns = useCallback(
      (id: string, isShift?: boolean): void => {
        onToggleStatus(id, isShift, visibleItemsRef.current);
      },
      [onToggleStatus]
    );

    const columns = useMemo(
      () =>
        buildSubtitleColumns({
          columnVisibility,
          isAssFile,
          t,
          onToggleStatus: handleToggleStatusForColumns,
          onConfirmRow,
          onIgnoreRow,
        }),
      [columnVisibility, isAssFile, t, handleToggleStatusForColumns, onConfirmRow, onIgnoreRow]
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
      // Pagination is not used here; disable TanStack's deferred page-index reset.
      autoResetPageIndex: false,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
      getFilteredRowModel: getFilteredRowModel(),
      getRowId: (row) => row.id,
    });

    const rows = table.getRowModel().rows;

    const visibleItems = useMemo(() => rows.map((row) => row.original), [rows]);
    visibleItemsRef.current = visibleItems;

    // Virtual row rendering
    const rowVirtualizer = useVirtualizer({
      count: rows.length,
      getScrollElement: () => scrollContainerRef.current,
      estimateSize: () => ESTIMATED_ROW_HEIGHT,
      overscan: OVERSCAN_COUNT,
    });

    const activeIndex = rows.findIndex((row) => row.original.id === activeId);
    const lastScrolledActiveIdRef = useRef<string | null>(null);

    useEffect(() => {
      if (activeIndex < 0) {
        lastScrolledActiveIdRef.current = null;
        return;
      }
      if (lastScrolledActiveIdRef.current === activeId) return;
      lastScrolledActiveIdRef.current = activeId;
      rowVirtualizer.scrollToIndex(activeIndex, { align: "auto" });
    }, [activeId, activeIndex, rowVirtualizer]);

    const handleSelectAll = useSelectAllVisibleRows(
      visibleItemsRef,
      activeId,
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId
    );

    useSubtitleHotkeys({
      itemsList: visibleItems,
      selectedItemId: activeId,
      anchorItemId,
      handleExport,
      handleClearAllTags,
      handleToggleStatus: handleToggleStatusForColumns,
      onSelectAll: handleSelectAll,
      onConfirmRow,
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId,
    });

    const handleTbodyMouseDown = useCallback(
      (e: MouseEvent<HTMLTableSectionElement>): void => {
        const item = getVisibleRowItem(e.target, visibleItems);
        if (item) onRowMouseDown(item, e, visibleItems);
      },
      [visibleItems, onRowMouseDown]
    );

    const handleTbodyMouseOver = useCallback(
      (e: MouseEvent<HTMLTableSectionElement>): void => {
        const item = getVisibleRowItem(e.target, visibleItems);
        if (item) onRowMouseEnter(item, visibleItems);
      },
      [visibleItems, onRowMouseEnter]
    );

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
          <table
            role="grid"
            aria-rowcount={rows.length + 1}
            className="w-full min-w-full text-left border-collapse"
          >
            <thead className="sticky top-0 bg-surface-container-high z-10 border-b border-outline-variant/40 block w-full min-w-full">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="flex w-full min-w-full items-center">
                  {headerGroup.headers.map((header) => {
                    const isFluid = header.column.id === "content";
                    const isSelectCol = header.column.id === "select";
                    const canSort = header.column.getCanSort();
                    const sortState = header.column.getIsSorted();
                    let headerClass =
                      "py-2 font-mono-sm text-mono-sm uppercase tracking-wider text-on-surface-variant font-semibold select-none flex items-center ";

                    if (isSelectCol) {
                      headerClass += "px-2 justify-center flex-none ";
                    } else if (isFluid) {
                      headerClass += "px-cell-padding-x flex-1 min-w-0 ";
                    } else {
                      headerClass += "px-cell-padding-x flex-none ";
                    }

                    const headerContent = (
                      <>
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sortState === "asc" && (
                          <ChevronUp size={12} className="text-primary inline-block shrink-0" />
                        )}
                        {sortState === "desc" && (
                          <ChevronDown size={12} className="text-primary inline-block shrink-0" />
                        )}
                      </>
                    );

                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={
                          canSort
                            ? sortState === "asc"
                              ? "ascending"
                              : sortState === "desc"
                                ? "descending"
                                : "none"
                            : undefined
                        }
                        style={{
                          width: isFluid ? undefined : header.getSize(),
                          minWidth: isFluid ? 150 : header.getSize(),
                        }}
                        className={headerClass}
                      >
                        {header.isPlaceholder ? null : (
                          <div className="relative flex items-center justify-between w-full">
                            {canSort ? (
                              <button
                                type="button"
                                className="cursor-pointer select-none flex items-center gap-1"
                                onClick={header.column.getToggleSortingHandler()}
                              >
                                {headerContent}
                              </button>
                            ) : (
                              <div className="flex items-center gap-1">{headerContent}</div>
                            )}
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
                  const row: Row<SubtitleItem> | undefined = rows[virtualRow.index];
                  if (!row) return null;
                  return (
                    <VirtualTableRow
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
  }
);

SubtitleTable.displayName = "SubtitleTable";
