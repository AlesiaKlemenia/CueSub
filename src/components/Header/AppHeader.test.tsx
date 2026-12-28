import { fireEvent, render, screen } from "@testing-library/react";
import { SubtitleFile } from "@types";
import { translations } from "@utils/i18n";

import { useSubtitles } from "../../features/subtitles/context/SubtitleContext";
import { AppHeader } from "./AppHeader";

jest.mock("lucide-react", () => ({
  PanelLeftClose: () => <span data-testid="panel-close" />,
  PanelLeftOpen: () => <span data-testid="panel-open" />,
  ChevronDown: () => <span data-testid="chevron-down" />,
  FileCode: () => <span data-testid="file-code" />,
  FileSpreadsheet: () => <span data-testid="file-spreadsheet" />,
  Globe: () => <span data-testid="globe" />,
  Layers: () => <span data-testid="layers" />,
  Moon: () => <span data-testid="moon" />,
  Sun: () => <span data-testid="sun" />,
}));

jest.mock("../../features/subtitles/context/SubtitleContext", () => ({
  useSubtitles: jest.fn(),
}));

const mockFile: SubtitleFile = {
  id: "file-1",
  name: "demo.ass",
  encoding: "utf-8",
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
  const exportHook = {
    warningOpen: false,
    pendingExportAction: null,
    handleClearTags: jest.fn(),
    handleExport: jest.fn(),
    handleExportAss: jest.fn(),
    handleExportCombined: jest.fn(),
    handleConfirmExport: jest.fn(),
    handleCancelExport: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useSubtitles as unknown as jest.Mock).mockReturnValue({
      activeFile: mockFile,
      statusSort: null,
      setStatusSort,
      setFiles: jest.fn(),
      validationConfig: {},
      selectedItemIds: [],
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
        exportHook={exportHook}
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

  it("delegates export actions to the provided exportHook instead of creating its own", () => {
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "Экспортировать" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Экспортировать субтитры в VTT" }));

    expect(exportHook.handleExport).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Экспортировать" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Экспортировать надписи в ASS" }));

    expect(exportHook.handleExportAss).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Экспортировать" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Комбинированный экспорт" }));

    expect(exportHook.handleExportCombined).toHaveBeenCalledTimes(1);
  });
});
