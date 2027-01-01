import { ESTIMATED_ROW_HEIGHT, OVERSCAN_COUNT, TABLE_SCROLL_PADDING_FALLBACK } from "@constants";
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
import {
  type CSSProperties,
  type FC,
  type JSX,
  memo,
  type MouseEvent,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { buildSubtitleColumns, type ColumnVisibility } from "./subtitleColumns";
import { SubtitleTableHeader } from "./SubtitleTableHeader";
import { SubtitleTableSearch } from "./SubtitleTableSearch";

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
      style={style}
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
      handleUndo,
      handleRedo,
    } = useSubtitleActions();

    const [sorting, setSorting] = useState<SortingState>([]);
    const [globalFilter, setGlobalFilter] = useState("");
    // Keep typing responsive: the input updates immediately while filtering runs deferred.
    const deferredFilter = useDeferredValue(globalFilter);

    // Search from one file must not apply to another file
    useEffect(() => {
      setGlobalFilter("");
    }, [activeFileId]);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const tableRef = useRef<HTMLTableElement>(null);
    const tableHeaderRef = useRef<HTMLTableSectionElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const [scrollPaddingEnd, setScrollPaddingEnd] = useState(TABLE_SCROLL_PADDING_FALLBACK);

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
        globalFilter: deferredFilter,
      },
      onSortingChange: setSorting,
      onGlobalFilterChange: setGlobalFilter,
      // Pagination is not used here; disable TanStack's deferred page-index reset.
      autoResetPageIndex: false,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
      getFilteredRowModel: getFilteredRowModel(),
      getRowId: (row) => row.id,
    });

    const rows = table.getRowModel().rows;

    const visibleItems = useMemo(() => rows.map((row) => row.original), [rows]);
    useEffect(() => {
      visibleItemsRef.current = visibleItems;
    }, [visibleItems]);

    // Key measurements by stable row id: filtering/sorting shifts indices, and index-keyed
    // cached heights would be applied to the wrong rows (overlapping rows after status change).
    const getRowKey = useCallback(
      (index: number): string | number => rows[index]?.id ?? index,
      [rows]
    );

    // The scroll container includes the sticky header and, when the table is wider than
    // the viewport, a horizontal scrollbar. Reserve both so scrollToIndex uses the area
    // actually visible to the user and does not clip the bottom row.
    useLayoutEffect(() => {
      const header = tableHeaderRef.current;
      const scrollEl = scrollContainerRef.current;
      if (!header || !scrollEl) return;

      const measureScrollPaddingEnd = (): void => {
        const headerHeight = header.getBoundingClientRect().height;
        if (headerHeight <= 0) return;

        const scrollbarHeight = Math.max(scrollEl.offsetHeight - scrollEl.clientHeight, 0);
        const nextPadding = Math.ceil(headerHeight + scrollbarHeight);
        setScrollPaddingEnd((prev) => (prev === nextPadding ? prev : nextPadding));
      };

      measureScrollPaddingEnd();

      const tableEl = tableRef.current;
      if (typeof ResizeObserver === "undefined") {
        window.addEventListener("resize", measureScrollPaddingEnd);
        return () => window.removeEventListener("resize", measureScrollPaddingEnd);
      }

      const observer = new ResizeObserver(measureScrollPaddingEnd);
      observer.observe(header);
      observer.observe(scrollEl);
      if (tableEl) observer.observe(tableEl);
      return () => observer.disconnect();
    }, []);

    // Virtual row rendering
    const rowVirtualizer = useVirtualizer({
      count: rows.length,
      getScrollElement: () => scrollContainerRef.current,
      estimateSize: () => ESTIMATED_ROW_HEIGHT,
      getItemKey: getRowKey,
      overscan: OVERSCAN_COUNT,
      scrollPaddingEnd,
    });

    const activeIndex = rows.findIndex((row) => row.original.id === activeId);
    const lastScrollStateRef = useRef<{ activeId: string | null; padding: number } | null>(null);

    useEffect(() => {
      if (activeIndex < 0) {
        lastScrollStateRef.current = null;
        return;
      }
      if (
        lastScrollStateRef.current?.activeId === activeId &&
        lastScrollStateRef.current.padding === scrollPaddingEnd
      ) {
        return;
      }
      lastScrollStateRef.current = { activeId, padding: scrollPaddingEnd };
      rowVirtualizer.scrollToIndex(activeIndex, { align: "auto" });
    }, [activeId, activeIndex, rowVirtualizer, scrollPaddingEnd]);

    const handleSelectAll = useSelectAllVisibleRows(
      visibleItemsRef,
      activeId,
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId
    );

    const handleFocusSearch = useCallback((): void => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    }, []);

    useSubtitleHotkeys({
      itemsList: visibleItems,
      selectedItemId: activeId,
      anchorItemId,
      handleExport,
      handleClearAllTags,
      handleToggleStatus: handleToggleStatusForColumns,
      handleUndo,
      handleRedo,
      onSelectAll: handleSelectAll,
      onFocusSearch: handleFocusSearch,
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
        <SubtitleTableSearch
          value={globalFilter}
          onChange={setGlobalFilter}
          inputRef={searchInputRef}
          t={t}
        />

        <div className="flex-1 overflow-auto" ref={scrollContainerRef}>
          <table
            ref={tableRef}
            role="grid"
            aria-rowcount={rows.length + 1}
            className="w-full min-w-full text-left border-collapse"
          >
            <SubtitleTableHeader
              headerGroups={table.getHeaderGroups()}
              t={t}
              headerRef={tableHeaderRef}
            />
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
