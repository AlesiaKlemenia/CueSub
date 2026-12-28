import { SubtitleActionsContext } from "@features/subtitles/context/SubtitleActionsContext";
import {
  type SubtitleActionsContextType,
  type SubtitleDataContextType,
} from "@features/subtitles/context/SubtitleContext.types";
import { SubtitleDataContext } from "@features/subtitles/context/SubtitleDataContext";
import { fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleFile, type ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";
import { type ReactElement } from "react";

import { SubtitleTableContainer } from "./SubtitleTableContainer";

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

  const setStatusSort = jest.fn();

  const createData = (
    activeFile: SubtitleFile | null,
    overrides: Partial<SubtitleDataContextType> = {}
  ): SubtitleDataContextType => ({
    files: activeFile ? [activeFile] : [],
    activeFileId: activeFile?.id ?? null,
    activeFile,
    activeItem: null,
    encoding: "utf-8",
    validationConfig,
    statusSort: null,
    availableStyles: [],
    availableActors: [],
    availableEffects: [],
    isAssFile: false,
    fileErrorMsg: "",
    fileWarningModal: null,
    isUploading: false,
    ...overrides,
  });

  const createActions = (): SubtitleActionsContextType => ({
    setFiles: jest.fn(),
    setEncoding: jest.fn(),
    setValidationConfig: jest.fn(),
    setStatusSort,
    setFileErrorMsg: jest.fn(),
    setFileWarningModal: jest.fn(),
    setIsUploading: jest.fn(),
    handleUploadFiles: jest.fn(),
    handleDeleteFile: jest.fn(),
    handleSwitchFile: jest.fn(),
    handleClearAllFiles: jest.fn(),
    handleToggleStatus: jest.fn(),
    handleConfirmRow: jest.fn(),
    handleIgnoreRow: jest.fn(),
    handleSaveEditor: jest.fn(),
    handleClearTags: jest.fn(),
  });

  const renderContainer = (
    activeFile: SubtitleFile | null,
    dataOverrides: Partial<SubtitleDataContextType> = {}
  ): ReactElement => (
    <SubtitleDataContext.Provider value={createData(activeFile, dataOverrides)}>
      <SubtitleActionsContext.Provider value={createActions()}>
        <SubtitleTableContainer handleExport={jest.fn()} t={translations.ru} />
      </SubtitleActionsContext.Provider>
    </SubtitleDataContext.Provider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("computes columnVisibility based on file items and passes it down", () => {
    render(renderContainer(createMockFile("file-1")));

    expect(screen.getByTestId("has-start-time").textContent).toBe("true");
    expect(screen.getByTestId("has-style").textContent).toBe("true");
    expect(screen.getByTestId("has-actor").textContent).toBe("false");
  });

  it("recomputes columnVisibility when actor/style appears in the same file", () => {
    const file = createMockFile("file-1");

    const { rerender } = render(renderContainer(file));

    expect(screen.getByTestId("has-actor").textContent).toBe("false");

    const updatedFile = createMockFile("file-1", [
      {
        ...file.items[0]!,
        actor: "New Actor",
      },
    ]);

    rerender(renderContainer(updatedFile));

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

    const { rerender } = render(renderContainer(file1));
    expect(screen.getByTestId("has-actor").textContent).toBe("false");

    rerender(renderContainer(file2, { isAssFile: true }));
    expect(screen.getByTestId("has-actor").textContent).toBe("true");

    rerender(renderContainer(file1));
    expect(screen.getByTestId("has-actor").textContent).toBe("false");
  });

  it("renders the status filter bar and resets sorting through actions", () => {
    render(
      renderContainer(createMockFile("file-1"), {
        statusSort: "suspected",
      })
    );

    const resetButton = screen.getByRole("button", { name: translations.ru.reset });
    fireEvent.click(resetButton);

    expect(setStatusSort).toHaveBeenCalledWith(null);
  });
});
