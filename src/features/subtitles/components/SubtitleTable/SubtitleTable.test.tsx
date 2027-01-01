import { TABLE_SCROLL_PADDING_FALLBACK } from "@constants";
import { SubtitleActionsContext } from "@features/subtitles/context/SubtitleActionsContext";
import {
  type SubtitleActionsContextType,
  type SubtitleDataContextType,
  type SubtitleSelectionContextType,
} from "@features/subtitles/context/SubtitleContext.types";
import { SubtitleDataContext } from "@features/subtitles/context/SubtitleDataContext";
import { SubtitleSelectionContext } from "@features/subtitles/context/SubtitleSelectionContext";
import { useVirtualizer } from "@tanstack/react-virtual";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { type SubtitleItem } from "@types";
import { translations } from "@utils/i18n";
import { type MouseEvent, type ReactElement } from "react";

import { type ColumnVisibility } from "./subtitleColumns";
import { SubtitleTable } from "./SubtitleTable";

const mockScrollToIndex = jest.fn();

jest.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: jest.fn((options: { count: number }) => ({
    getVirtualItems: () =>
      Array.from({ length: options.count }, (_, index) => ({
        index,
        key: index,
        start: index * 40,
        size: 40,
      })),
    getTotalSize: () => options.count * 40,
    scrollToIndex: mockScrollToIndex,
    measureElement: jest.fn(),
  })),
}));

jest.mock("lucide-react", () => ({
  AlertTriangle: () => <span data-testid="alert-triangle" />,
  CheckCircle: () => <span data-testid="check-circle" />,
  ChevronDown: () => <span data-testid="chevron-down" />,
  ChevronUp: () => <span data-testid="chevron-up" />,
  EyeOff: () => <span data-testid="eye-off" />,
  Search: () => <span data-testid="search" />,
  X: () => <span data-testid="x" />,
  XCircle: () => <span data-testid="x-circle" />,
}));

const columnVisibility: ColumnVisibility = {
  hasStartTime: true,
  hasEndTime: true,
  hasStyle: true,
  hasActor: false,
  hasEffect: false,
  hasContent: true,
};

const items: SubtitleItem[] = [
  {
    id: "item-1",
    index: 1,
    startTime: "00:00:01.000",
    endTime: "00:00:02.000",
    style: "Default",
    actor: "",
    effect: "",
    content: "Beta line",
    status: "normal",
    manualDecision: "none",
  },
  {
    id: "item-2",
    index: 2,
    startTime: "00:00:02.000",
    endTime: "00:00:03.000",
    style: "Default",
    actor: "",
    effect: "",
    content: "Alpha line",
    status: "normal",
    manualDecision: "none",
  },
  {
    id: "item-3",
    index: 3,
    startTime: "00:00:03.000",
    endTime: "00:00:04.000",
    style: "Default",
    actor: "",
    effect: "",
    content: "Gamma line",
    status: "suspected",
    manualDecision: "none",
  },
];

interface TableTestOptions {
  activeFileId: string;
  items: SubtitleItem[];
  activeId: string | null;
  selectedIds: string[];
  anchorItemId: string | null;
  handleExport: () => void;
  handleClearAllTags: () => void;
  handleUndo: () => void;
  handleRedo: () => void;
  setSelectedItemId: (id: string | null) => void;
  setSelectedItemIds: (ids: string[]) => void;
  setAnchorItemId: (id: string | null) => void;
  onRowMouseDown: (item: SubtitleItem, e: MouseEvent, visibleItems?: SubtitleItem[]) => void;
  onRowMouseEnter: (item: SubtitleItem, visibleItems?: SubtitleItem[]) => void;
  onToggleStatus: (id: string, isShift?: boolean, visibleItems?: SubtitleItem[]) => void;
  onConfirmRow: (id: string) => void;
  onIgnoreRow: (id: string) => void;
  columnVisibility: ColumnVisibility;
  isAssFile: boolean;
  t: typeof translations.en;
}

const createOptions = (overrides: Partial<TableTestOptions> = {}): TableTestOptions => ({
  activeFileId: "file-1",
  items,
  activeId: null,
  selectedIds: [],
  anchorItemId: null,
  handleExport: jest.fn(),
  handleClearAllTags: jest.fn(),
  handleUndo: jest.fn(),
  handleRedo: jest.fn(),
  setSelectedItemId: jest.fn(),
  setSelectedItemIds: jest.fn(),
  setAnchorItemId: jest.fn(),
  onRowMouseDown: jest.fn(),
  onRowMouseEnter: jest.fn(),
  onToggleStatus: jest.fn(),
  onConfirmRow: jest.fn(),
  onIgnoreRow: jest.fn(),
  columnVisibility,
  isAssFile: false,
  t: translations.en,
  ...overrides,
});

const buildTableTree = (options: TableTestOptions): ReactElement => {
  const data: SubtitleDataContextType = {
    files: [],
    activeFileId: options.activeFileId,
    activeFile: null,
    activeItem: null,
    statusSort: null,
    isAssFile: options.isAssFile,
    fileErrorMsg: "",
    fileWarningModal: null,
    isUploading: false,
    canUndo: false,
    canRedo: false,
    historyRevision: 0,
  };

  const selection: SubtitleSelectionContextType = {
    selectedItemId: options.activeId,
    selectedItemIds: options.selectedIds,
    anchorItemId: options.anchorItemId,
    isMouseSelecting: false,
    setSelectedItemId:
      options.setSelectedItemId as SubtitleSelectionContextType["setSelectedItemId"],
    setSelectedItemIds:
      options.setSelectedItemIds as SubtitleSelectionContextType["setSelectedItemIds"],
    setAnchorItemId: options.setAnchorItemId as SubtitleSelectionContextType["setAnchorItemId"],
    setIsMouseSelecting: jest.fn(),
    handleRowMouseDown: options.onRowMouseDown,
    handleRowMouseEnter: options.onRowMouseEnter,
    resetSelection: jest.fn(),
  };

  const actions: SubtitleActionsContextType = {
    setStatusSort: jest.fn(),
    setFileErrorMsg: jest.fn(),
    setFileWarningModal: jest.fn(),
    setIsUploading: jest.fn(),
    handleUploadFiles: jest.fn(),
    handleDeleteFile: jest.fn(),
    handleSwitchFile: jest.fn(),
    handleClearAllFiles: jest.fn(),
    handleToggleStatus: options.onToggleStatus,
    handleConfirmRow: options.onConfirmRow,
    handleIgnoreRow: options.onIgnoreRow,
    handleSaveEditor: jest.fn(),
    handleClearTags: options.handleClearAllTags,
    commitFileChange: jest.fn(),
    confirmExportConversion: jest.fn(),
    handleUndo: options.handleUndo,
    handleRedo: options.handleRedo,
  };

  return (
    <SubtitleDataContext.Provider value={data}>
      <SubtitleSelectionContext.Provider value={selection}>
        <SubtitleActionsContext.Provider value={actions}>
          <SubtitleTable
            items={options.items}
            columnVisibility={options.columnVisibility}
            handleExport={options.handleExport}
            t={options.t}
          />
        </SubtitleActionsContext.Provider>
      </SubtitleSelectionContext.Provider>
    </SubtitleDataContext.Provider>
  );
};

const renderTable = (overrides: Partial<TableTestOptions> = {}): ReturnType<typeof render> =>
  render(buildTableTree(createOptions(overrides)));

describe("SubtitleTable", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("scrolls to the active row when activeId changes and not on unrelated re-renders", () => {
    const { rerender } = renderTable({ activeId: null });
    expect(mockScrollToIndex).not.toHaveBeenCalled();

    rerender(buildTableTree(createOptions({ activeId: "item-2" })));
    expect(mockScrollToIndex).toHaveBeenCalledTimes(1);
    expect(mockScrollToIndex).toHaveBeenCalledWith(1, { align: "auto" });

    // Re-render with the same activeId (new callback identities) should not scroll again.
    rerender(
      buildTableTree(
        createOptions({ activeId: "item-2", onConfirmRow: jest.fn(), onIgnoreRow: jest.fn() })
      )
    );
    expect(mockScrollToIndex).toHaveBeenCalledTimes(1);

    rerender(buildTableTree(createOptions({ activeId: "item-3" })));
    expect(mockScrollToIndex).toHaveBeenCalledTimes(2);
    expect(mockScrollToIndex).toHaveBeenLastCalledWith(2, { align: "auto" });
  });

  it("reserves the sticky header and horizontal scrollbar when scrolling rows into view", () => {
    const mockedUseVirtualizer = useVirtualizer as unknown as jest.Mock;
    const getVirtualizerOptions = (): { scrollPaddingEnd?: number } => {
      const calls = mockedUseVirtualizer.mock.calls;
      return calls[calls.length - 1]?.[0] as { scrollPaddingEnd?: number };
    };

    jest.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement
    ) {
      const height = this.tagName === "THEAD" ? 33 : 0;
      return {
        bottom: height,
        height,
        left: 0,
        right: 0,
        top: 0,
        width: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect;
    });
    jest.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement
    ) {
      return this.classList.contains("overflow-auto") ? 342 : 0;
    });
    jest.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (
      this: HTMLElement
    ) {
      return this.classList.contains("overflow-auto") ? 337 : 0;
    });

    const { container } = renderTable();

    // Visible rows start below the 33px sticky header and end above the 5px scrollbar.
    expect(getVirtualizerOptions().scrollPaddingEnd).toBe(38);
    const firstRow = container.querySelector('tbody tr[data-index="0"]') as HTMLElement;
    expect(firstRow.style.scrollMarginTop).toBe("");
  });

  it("uses the fallback scroll padding when layout measurements are unavailable", () => {
    const mockedUseVirtualizer = useVirtualizer as unknown as jest.Mock;
    renderTable();

    const calls = mockedUseVirtualizer.mock.calls;
    const options = calls[calls.length - 1]?.[0] as { scrollPaddingEnd?: number };
    expect(options.scrollPaddingEnd).toBe(TABLE_SCROLL_PADDING_FALLBACK);
  });

  it("exposes grid semantics, sortable header buttons and row selection state", () => {
    const { container } = renderTable({ selectedIds: ["item-1"] });

    const grid = screen.getByRole("grid");
    expect(grid).toHaveAttribute("aria-rowcount", String(items.length + 1));

    const contentHeaderButton = screen.getByRole("button", { name: translations.en.content });
    expect(contentHeaderButton).toHaveAttribute("type", "button");
    fireEvent.click(contentHeaderButton);
    expect(contentHeaderButton.closest("th")).toHaveAttribute("aria-sort", "ascending");

    const selectedRow = container.querySelector('tbody tr[data-id="item-1"]');
    expect(selectedRow).toHaveAttribute("aria-selected", "true");
    const unselectedRow = container.querySelector('tbody tr[data-id="item-2"]');
    expect(unselectedRow).toHaveAttribute("aria-selected", "false");
  });

  it("keeps row identity after sorting and selection stays attached to the item id", () => {
    const { container } = renderTable({ selectedIds: ["item-1"] });

    const contentHeader = screen.getByText(translations.en.content);
    fireEvent.click(contentHeader);

    const rowIds = Array.from(container.querySelectorAll("tbody tr[data-id]")).map((row) =>
      row.getAttribute("data-id")
    );
    expect(rowIds).toEqual(["item-2", "item-1", "item-3"]);

    const selectedRow = container.querySelector('tbody tr[data-id="item-1"]');
    expect(selectedRow?.className).toContain("selected-row");
    const unselectedRow = container.querySelector('tbody tr[data-id="item-2"]');
    expect(unselectedRow?.className).not.toContain("selected-row");
  });

  it("resets the search filter when switching to another file", async () => {
    const { rerender } = renderTable({ activeFileId: "file-1" });

    const searchInput = screen.getByPlaceholderText(translations.en.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: "Alpha" } });

    await waitFor(() => {
      expect(screen.getByText("Alpha line")).toBeInTheDocument();
      expect(screen.queryByText("Beta line")).not.toBeInTheDocument();
    });

    rerender(buildTableTree(createOptions({ activeFileId: "file-2" })));

    expect(searchInput).toHaveValue("");
    expect(screen.getByText("Beta line")).toBeInTheDocument();
    expect(screen.getByText("Alpha line")).toBeInTheDocument();
  });

  it("passes visible rows to toggle and mouse handlers after filtering", async () => {
    const onToggleStatus = jest.fn();
    const onRowMouseDown = jest.fn();
    renderTable({
      onToggleStatus,
      onRowMouseDown,
    });

    const searchInput = screen.getByPlaceholderText(translations.en.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: "Alpha" } });
    await waitFor(() => {
      expect(screen.queryByText("Beta line")).not.toBeInTheDocument();
    });

    const checkbox = screen.getByRole("checkbox", { name: translations.en.toggleSignStatus });
    fireEvent.click(checkbox, { shiftKey: true });

    expect(onToggleStatus).toHaveBeenCalledWith("item-2", true, [items[1]]);

    const row = document.querySelector('tbody tr[data-id="item-2"]') as HTMLTableRowElement;
    fireEvent.mouseDown(row, { button: 0 });

    expect(onRowMouseDown).toHaveBeenCalledWith(items[1], expect.anything(), [items[1]]);
  });

  it("selects all rows on Ctrl+A without filters and keeps an existing active row", () => {
    const setSelectedItemId = jest.fn();
    const setSelectedItemIds = jest.fn();
    const setAnchorItemId = jest.fn();
    renderTable({
      activeId: "item-2",
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId,
    });

    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });

    expect(setSelectedItemIds).toHaveBeenCalledWith(["item-1", "item-2", "item-3"]);
    expect(setAnchorItemId).toHaveBeenCalledWith("item-1");
    expect(setSelectedItemId).not.toHaveBeenCalled();
  });

  it("selects only rows matching the search filter on Ctrl+A and updates a hidden active row", async () => {
    const setSelectedItemId = jest.fn();
    const setSelectedItemIds = jest.fn();
    const setAnchorItemId = jest.fn();
    renderTable({
      activeId: "item-1",
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId,
    });

    fireEvent.change(screen.getByPlaceholderText(translations.en.searchPlaceholder), {
      target: { value: "Alpha" },
    });
    await waitFor(() => {
      expect(screen.queryByText("Beta line")).not.toBeInTheDocument();
    });

    fireEvent.keyDown(window, { key: "a", code: "KeyA", metaKey: true });

    expect(setSelectedItemIds).toHaveBeenCalledWith(["item-2"]);
    expect(setAnchorItemId).toHaveBeenCalledWith("item-2");
    expect(setSelectedItemId).toHaveBeenCalledWith("item-2");
  });

  it("selects only status-filtered rows passed to the table", () => {
    const suspectedItems = items.filter((item) => item.status === "suspected");
    const setSelectedItemId = jest.fn();
    const setSelectedItemIds = jest.fn();
    const setAnchorItemId = jest.fn();
    renderTable({
      items: suspectedItems,
      activeId: "item-1",
      setSelectedItemId,
      setSelectedItemIds,
      setAnchorItemId,
    });

    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });

    expect(setSelectedItemIds).toHaveBeenCalledWith(["item-3"]);
    expect(setAnchorItemId).toHaveBeenCalledWith("item-3");
    expect(setSelectedItemId).toHaveBeenCalledWith("item-3");
  });

  it("focuses the search input on Ctrl+F and Cmd+F and selects the current query", async () => {
    renderTable();

    const searchInput = screen.getByPlaceholderText(
      translations.en.searchPlaceholder
    ) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: "Alpha" } });
    await waitFor(() => {
      expect(screen.queryByText("Beta line")).not.toBeInTheDocument();
    });
    expect(searchInput).not.toHaveFocus();

    fireEvent.keyDown(window, { key: "f", code: "KeyF", ctrlKey: true });
    expect(searchInput).toHaveFocus();
    expect(searchInput.selectionStart).toBe(0);
    expect(searchInput.selectionEnd).toBe(5);

    searchInput.blur();
    fireEvent.change(searchInput, { target: { value: "Gamma" } });
    expect(searchInput).not.toHaveFocus();
    fireEvent.keyDown(window, { key: "f", code: "KeyF", metaKey: true });
    expect(searchInput).toHaveFocus();
    expect(searchInput.selectionStart).toBe(0);
    expect(searchInput.selectionEnd).toBe(5);
  });

  it("clears the search filter with the × button and keeps focus in the input", async () => {
    renderTable();

    const searchInput = screen.getByPlaceholderText(translations.en.searchPlaceholder);
    expect(
      screen.queryByRole("button", { name: translations.en.clearSearch })
    ).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "Alpha" } });
    await waitFor(() => {
      expect(screen.queryByText("Beta line")).not.toBeInTheDocument();
    });

    const clearButton = screen.getByRole("button", { name: translations.en.clearSearch });
    fireEvent.click(clearButton);

    expect(searchInput).toHaveValue("");
    expect(searchInput).toHaveFocus();
    await waitFor(() => {
      expect(screen.getByText("Beta line")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: translations.en.clearSearch })
    ).not.toBeInTheDocument();
  });

  it("keeps input focus, value and caret position after deferred re-filtering", async () => {
    renderTable();

    const searchInput = screen.getByPlaceholderText(
      translations.en.searchPlaceholder
    ) as HTMLInputElement;
    searchInput.focus();

    fireEvent.change(searchInput, { target: { value: "Al" } });
    await waitFor(() => {
      expect(screen.getByText("Alpha line")).toBeInTheDocument();
    });

    fireEvent.change(searchInput, { target: { value: "Alp" } });
    await waitFor(() => {
      expect(screen.queryByText("Beta line")).not.toBeInTheDocument();
    });

    expect(searchInput).toHaveValue("Alp");
    expect(searchInput).toHaveFocus();
    searchInput.setSelectionRange(2, 2);
    expect(searchInput.selectionStart).toBe(2);
    expect(searchInput.selectionEnd).toBe(2);
  });

  it("keys virtualizer measurements by row id so filtered rows keep their measured sizes", () => {
    const mockedUseVirtualizer = useVirtualizer as unknown as jest.Mock;
    const getLastVirtualizerOptions = (): {
      getItemKey?: (index: number) => string | number;
    } => {
      const calls = mockedUseVirtualizer.mock.calls;
      return calls[calls.length - 1]?.[0] as {
        getItemKey?: (index: number) => string | number;
      };
    };

    const { rerender } = renderTable();
    const initialOptions = getLastVirtualizerOptions();
    expect(initialOptions.getItemKey).toBeDefined();
    expect(initialOptions.getItemKey?.(0)).toBe("item-1");
    expect(initialOptions.getItemKey?.(1)).toBe("item-2");

    const remainingItems = items.filter((item) => item.id !== "item-1");
    rerender(buildTableTree(createOptions({ items: remainingItems })));

    const filteredOptions = getLastVirtualizerOptions();
    expect(filteredOptions.getItemKey?.(0)).toBe("item-2");
    expect(filteredOptions.getItemKey?.(1)).toBe("item-3");
  });

  it("wires Ctrl+Z and Ctrl+Y to context history actions", () => {
    const handleUndo = jest.fn();
    const handleRedo = jest.fn();
    renderTable({ handleUndo, handleRedo });

    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    expect(handleUndo).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    expect(handleRedo).toHaveBeenCalledTimes(1);
  });
});
