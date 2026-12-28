import { SEARCH_DEBOUNCE_MS } from "@constants";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { SubtitleItem, ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";
import { ComponentProps } from "react";

import { ColumnVisibility } from "./subtitleColumns";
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
  XCircle: () => <span data-testid="x-circle" />,
}));

type SubtitleTableProps = ComponentProps<typeof SubtitleTable>;

const columnVisibility: ColumnVisibility = {
  hasStartTime: true,
  hasEndTime: true,
  hasStyle: true,
  hasActor: false,
  hasEffect: false,
  hasContent: true,
};

const validationConfig: ValidationRulesConfig = {
  uppercaseOnly: false,
  containsTags: false,
  sovetRomantica: false,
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

const createProps = (overrides: Partial<SubtitleTableProps> = {}): SubtitleTableProps => ({
  activeFileId: "file-1",
  items,
  activeId: null,
  selectedIds: [],
  anchorItemId: null,
  handleExport: jest.fn(),
  handleClearAllTags: jest.fn(),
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
  validationConfig,
  t: translations.en,
  ...overrides,
});

describe("SubtitleTable", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("scrolls to the active row when activeId changes and not on unrelated re-renders", () => {
    const { rerender } = render(<SubtitleTable {...createProps({ activeId: null })} />);
    expect(mockScrollToIndex).not.toHaveBeenCalled();

    rerender(<SubtitleTable {...createProps({ activeId: "item-2" })} />);
    expect(mockScrollToIndex).toHaveBeenCalledTimes(1);
    expect(mockScrollToIndex).toHaveBeenCalledWith(1, { align: "auto" });

    // Re-render with the same activeId (new callback identities) should not scroll again.
    rerender(
      <SubtitleTable
        {...createProps({ activeId: "item-2", onConfirmRow: jest.fn(), onIgnoreRow: jest.fn() })}
      />
    );
    expect(mockScrollToIndex).toHaveBeenCalledTimes(1);

    rerender(<SubtitleTable {...createProps({ activeId: "item-3" })} />);
    expect(mockScrollToIndex).toHaveBeenCalledTimes(2);
    expect(mockScrollToIndex).toHaveBeenLastCalledWith(2, { align: "auto" });
  });

  it("exposes grid semantics, sortable header buttons and row selection state", () => {
    const { container } = render(<SubtitleTable {...createProps({ selectedIds: ["item-1"] })} />);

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
    const { container } = render(<SubtitleTable {...createProps({ selectedIds: ["item-1"] })} />);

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

  it("resets the search filter when switching to another file", () => {
    jest.useFakeTimers();
    const { rerender } = render(<SubtitleTable {...createProps({ activeFileId: "file-1" })} />);

    const searchInput = screen.getByPlaceholderText(translations.en.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: "Alpha" } });

    act(() => {
      jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });

    expect(screen.getByText("Alpha line")).toBeInTheDocument();
    expect(screen.queryByText("Beta line")).not.toBeInTheDocument();

    rerender(<SubtitleTable {...createProps({ activeFileId: "file-2" })} />);

    expect(searchInput).toHaveValue("");
    expect(screen.getByText("Beta line")).toBeInTheDocument();
    expect(screen.getByText("Alpha line")).toBeInTheDocument();
  });

  it("passes visible rows to toggle and mouse handlers after filtering", () => {
    jest.useFakeTimers();
    const onToggleStatus = jest.fn();
    const onRowMouseDown = jest.fn();
    render(
      <SubtitleTable
        {...createProps({
          onToggleStatus,
          onRowMouseDown,
        })}
      />
    );

    const searchInput = screen.getByPlaceholderText(translations.en.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: "Alpha" } });

    act(() => {
      jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });

    const checkbox = screen.getByRole("checkbox", { name: translations.en.toggleSignStatus });
    fireEvent.click(checkbox, { shiftKey: true });

    expect(onToggleStatus).toHaveBeenCalledWith("item-2", true, [items[1]]);

    const row = document.querySelector('tbody tr[data-id="item-2"]') as HTMLTableRowElement;
    fireEvent.mouseDown(row, { button: 0 });

    expect(onRowMouseDown).toHaveBeenCalledWith(items[1], expect.anything(), [items[1]]);
  });
});
