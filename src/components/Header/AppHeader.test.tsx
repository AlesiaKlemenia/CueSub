import { fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleFile } from "@types";
import { translations } from "@utils/i18n";

import { useSubtitleActions } from "../../features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "../../features/subtitles/context/SubtitleDataContext";
import { AppHeader } from "./AppHeader";

jest.mock("lucide-react", () => ({
  Archive: () => <span data-testid="archive-icon" />,
  PanelLeftClose: () => <span data-testid="panel-close" />,
  PanelLeftOpen: () => <span data-testid="panel-open" />,
  ChevronDown: () => <span data-testid="chevron-down" />,
  FileCode: () => <span data-testid="file-code" />,
  FileSpreadsheet: () => <span data-testid="file-spreadsheet" />,
  Globe: () => <span data-testid="globe" />,
  Layers: () => <span data-testid="layers" />,
  Moon: () => <span data-testid="moon" />,
  Redo2: () => <span data-testid="redo-icon" />,
  Sun: () => <span data-testid="sun" />,
  Undo2: () => <span data-testid="undo-icon" />,
}));

jest.mock("../../features/subtitles/context/SubtitleDataContext", () => ({
  useSubtitleData: jest.fn(),
}));

jest.mock("../../features/subtitles/context/SubtitleActionsContext", () => ({
  useSubtitleActions: jest.fn(),
}));

const mockFile: SubtitleFile = {
  id: "file-1",
  name: "demo.ass",
  items: [
    {
      id: "item-1",
      index: 1,
      startTime: "00:00:01.000",
      endTime: "00:00:04.000",
      content: "Hello",
      style: "Default",
      actor: "",
      effect: "",
      status: "confirmed_sign",
      manualDecision: "none",
    },
  ],
};

describe("AppHeader", () => {
  const setStatusSort = jest.fn();
  const onToggleTheme = jest.fn();
  const onToggleSidebar = jest.fn();
  const onToggleLang = jest.fn();
  const onExport = jest.fn();
  const onExportAss = jest.fn();
  const onExportCombined = jest.fn();
  const onExportAll = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useSubtitleData as unknown as jest.Mock).mockReturnValue({
      files: [mockFile],
      activeFile: mockFile,
      statusSort: null,
      canUndo: false,
      canRedo: false,
    });
    (useSubtitleActions as unknown as jest.Mock).mockReturnValue({
      setStatusSort,
      handleUndo: jest.fn(),
      handleRedo: jest.fn(),
    });
  });

  const renderHeader = (): void => {
    render(
      <AppHeader
        darkMode={false}
        onToggleTheme={onToggleTheme}
        isSidebarVisible={true}
        onToggleSidebar={onToggleSidebar}
        lang="ru"
        onToggleLang={onToggleLang}
        t={translations.ru}
        onExport={onExport}
        onExportAss={onExportAss}
        onExportCombined={onExportCombined}
        onExportAll={onExportAll}
      />
    );
  };

  it("renders active file name and stats from SubtitleContext", () => {
    renderHeader();

    expect(screen.getByText("demo.ass")).toBeInTheDocument();
    expect(screen.getByText(/Всего: 1/i)).toBeInTheDocument();
  });

  it("calls setStatusSort when clicking status sort button", () => {
    renderHeader();

    const signsBtn = screen.getByRole("button", { name: /Надписи: 1/i });
    fireEvent.click(signsBtn);

    expect(setStatusSort).toHaveBeenCalledTimes(1);
  });

  it("delegates export actions to the provided callbacks instead of creating its own", () => {
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "Экспортировать" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Экспортировать субтитры в VTT" }));

    expect(onExport).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Экспортировать" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Экспортировать надписи в ASS" }));

    expect(onExportAss).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Экспортировать" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Комбинированный экспорт" }));

    expect(onExportCombined).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Экспортировать" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Экспорт всех файлов (ZIP)" }));

    expect(onExportAll).toHaveBeenCalledTimes(1);
  });
});
