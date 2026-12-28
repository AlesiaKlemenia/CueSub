import { render, screen } from "@testing-library/react";
import { SubtitleFile, ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";

import { SubtitleTableContainer, SubtitleTableContainerProps } from "./SubtitleTableContainer";

jest.mock("lucide-react", () => ({
  AlertTriangle: () => null,
  CheckCircle: () => null,
  EyeOff: () => null,
  XCircle: () => null,
}));

jest.mock("./SubtitleTable/SubtitleTable", () => ({
  SubtitleTable: jest.fn(({ columnVisibility }) => (
    <div data-testid="subtitle-table">
      <span data-testid="has-start-time">{String(columnVisibility.hasStartTime)}</span>
      <span data-testid="has-style">{String(columnVisibility.hasStyle)}</span>
      <span data-testid="has-actor">{String(columnVisibility.hasActor)}</span>
    </div>
  )),
}));

describe("SubtitleTableContainer", () => {
  const validationConfig: ValidationRulesConfig = {
    uppercaseOnly: false,
    containsTags: false,
    sovetRomantica: false,
  };

  const createMockFile = (
    id: string,
    items: SubtitleFile["items"] = [
      {
        id: "1",
        index: 1,
        startTime: "00:00:01.000",
        endTime: "00:00:02.000",
        style: "Default",
        actor: "",
        effect: "",
        content: "Hello",
        status: "normal",
        manualDecision: "none",
      },
    ]
  ): SubtitleFile => ({
    id,
    name: `${id}.srt`,
    encoding: "utf-8",
    items,
  });

  const createProps = (
    activeFile: SubtitleFile,
    overrides: Partial<SubtitleTableContainerProps> = {}
  ): SubtitleTableContainerProps => ({
    activeFile,
    statusSort: null,
    selectedItemId: null,
    selectedItemIds: [],
    anchorItemId: null,
    handleExport: jest.fn(),
    handleClearAllTags: jest.fn(),
    setSelectedItemId: jest.fn(),
    setSelectedItemIds: jest.fn(),
    setAnchorItemId: jest.fn(),
    isAssFile: false,
    validationConfig,
    t: translations.ru,
    onRowMouseDown: jest.fn(),
    onRowMouseEnter: jest.fn(),
    onToggleStatus: jest.fn(),
    onConfirmRow: jest.fn(),
    onIgnoreRow: jest.fn(),
    ...overrides,
  });

  it("computes columnVisibility based on file items and passes it down", () => {
    render(<SubtitleTableContainer {...createProps(createMockFile("file-1"))} />);

    expect(screen.getByTestId("has-start-time").textContent).toBe("true");
    expect(screen.getByTestId("has-style").textContent).toBe("true");
    expect(screen.getByTestId("has-actor").textContent).toBe("false");
  });

  it("recomputes columnVisibility when actor/style appears in the same file", () => {
    const file = createMockFile("file-1");

    const { rerender } = render(<SubtitleTableContainer {...createProps(file)} />);

    expect(screen.getByTestId("has-actor").textContent).toBe("false");

    const updatedFile = createMockFile("file-1", [
      {
        ...file.items[0],
        actor: "New Actor",
      },
    ]);

    rerender(<SubtitleTableContainer {...createProps(updatedFile)} />);

    expect(screen.getByTestId("has-actor").textContent).toBe("true");
  });

  it("recomputes columnVisibility when switching files", () => {
    const file1 = createMockFile("file-1");
    const file2 = createMockFile("file-2", [
      {
        id: "2",
        index: 1,
        startTime: "00:00:01.000",
        endTime: "00:00:02.000",
        style: "Default",
        actor: "Speaker 1",
        effect: "",
        content: "Line 2",
        status: "normal",
        manualDecision: "none",
      },
    ]);

    const { rerender } = render(<SubtitleTableContainer {...createProps(file1)} />);
    expect(screen.getByTestId("has-actor").textContent).toBe("false");

    rerender(<SubtitleTableContainer {...createProps(file2, { isAssFile: true })} />);
    expect(screen.getByTestId("has-actor").textContent).toBe("true");

    rerender(<SubtitleTableContainer {...createProps(file1)} />);
    expect(screen.getByTestId("has-actor").textContent).toBe("false");
  });
});
