import { SubtitleTable } from "@components/SubtitleTable";
import { render, screen } from "@testing-library/react";
import { SubtitleItem, ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";

jest.mock("lucide-react", () => ({
  AlertTriangle: () => <span data-testid="AlertTriangle" />,
  Check: () => <span data-testid="Check" />,
  CheckCircle: () => <span data-testid="CheckCircle" />,
  ChevronLeft: () => <span data-testid="ChevronLeft" />,
  ChevronRight: () => <span data-testid="ChevronRight" />,
  EyeOff: () => <span data-testid="EyeOff" />,
  Search: () => <span data-testid="Search" />,
  XCircle: () => <span data-testid="XCircle" />,
}));

describe("SubtitleTable Component", () => {
  const mockItems: SubtitleItem[] = [
    {
      id: "1",
      index: 1,
      startTime: "00:00:01,000",
      endTime: "00:00:03,000",
      style: "Default",
      actor: "Actor1",
      effect: "",
      content: "Hello World",
      status: "normal",
    },
    {
      id: "2",
      index: 2,
      startTime: "00:00:04,000",
      endTime: "00:00:06,000",
      style: "Sign",
      actor: "Actor2",
      effect: "Fade",
      content: "Suspected text here",
      status: "suspected",
    },
  ];

  const mockValidationConfig: ValidationRulesConfig = {
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  };

  const defaultProps = {
    items: mockItems,
    selectedIds: [],
    activeId: null,
    anchorItemId: null,
    handleExport: jest.fn(),
    handleClearAllTags: jest.fn(),
    setSelectedItemId: jest.fn(),
    setSelectedItemIds: jest.fn(),
    onRowMouseDown: jest.fn(),
    onRowMouseEnter: jest.fn(),
    onToggleStatus: jest.fn(),
    onConfirmRow: jest.fn(),
    onIgnoreRow: jest.fn(),
    isAssFile: true,
    validationConfig: mockValidationConfig,
    t: translations.ru,
  };

  test("renders all column headers correctly", () => {
    render(<SubtitleTable {...defaultProps} />);

    expect(screen.getByText(translations.ru.startTime)).toBeInTheDocument();
    expect(screen.getByText(translations.ru.endTime)).toBeInTheDocument();
    expect(screen.getByText(translations.ru.style)).toBeInTheDocument();
    expect(screen.getByText(translations.ru.actor)).toBeInTheDocument();
    expect(screen.getByText(translations.ru.effect)).toBeInTheDocument();
    expect(screen.getByText(translations.ru.content)).toBeInTheDocument();
  });

  test("renders content cells correctly", () => {
    render(<SubtitleTable {...defaultProps} />);

    expect(screen.getByText("Hello World")).toBeInTheDocument();
    expect(screen.getByText("Suspected text here")).toBeInTheDocument();
  });

  test("renders resizer element only for resizable columns", () => {
    const { container } = render(<SubtitleTable {...defaultProps} />);

    // Resizers are div elements with class containing 'cursor-col-resize'
    const resizers = container.querySelectorAll(".cursor-col-resize");

    // The resizer should be present for columns: Start, End, Style, Actor, Effect, Content
    // Columns select, status-indicator, row-actions have enableResizing: false
    expect(resizers.length).toBe(6);
  });
});
