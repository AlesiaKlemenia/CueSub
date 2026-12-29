import { render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { useSubtitleActions } from "../../features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "../../features/subtitles/context/SubtitleDataContext";
import { useAppLayoutState } from "../../hooks/useAppLayoutState";
import { MainAppContent } from "./MainAppContent";

jest.mock("lucide-react", () => ({
  UploadCloud: () => <span data-testid="upload-cloud-icon" />,
}));

jest.mock("../../features/subtitles/context/SubtitleDataContext", () => ({
  useSubtitleData: jest.fn(),
}));

jest.mock("../../features/subtitles/context/SubtitleActionsContext", () => ({
  useSubtitleActions: jest.fn(),
}));

jest.mock("../../hooks/useAppLayoutState", () => ({
  useAppLayoutState: jest.fn(),
}));

const appHeaderProps = jest.fn();
jest.mock("@components/Header/AppHeader", () => ({
  AppHeader: (props: unknown) => {
    appHeaderProps(props);
    return <div data-testid="app-header-mock">Header</div>;
  },
}));

jest.mock("@components/Sidebar/AppSidebar", () => ({
  AppSidebar: () => <div data-testid="app-sidebar-mock">Sidebar</div>,
}));

const appWorkspaceProps = jest.fn();
jest.mock("@components/layout/AppWorkspace", () => ({
  AppWorkspace: (props: unknown) => {
    appWorkspaceProps(props);
    return <div data-testid="app-workspace-mock">Workspace</div>;
  },
}));

jest.mock("@components/layout/LandingView", () => ({
  LandingView: () => <div data-testid="landing-view-mock">Landing</div>,
}));

jest.mock("@components/layout/Footer", () => ({
  Footer: () => <div data-testid="footer-mock">Footer</div>,
}));

jest.mock("@components/layout/AppModals", () => ({
  AppModals: () => <div data-testid="app-modals-mock">Modals</div>,
}));

describe("MainAppContent", () => {
  const defaultLayout = {
    lang: "ru",
    darkMode: false,
    sidebarVisible: true,
    settingsOpen: false,
    t: translations.ru,
    setSidebarVisible: jest.fn(),
    setSettingsOpen: jest.fn(),
    handleToggleLang: jest.fn(),
    handleToggleTheme: jest.fn(),
  };

  const mockSubtitleState = (
    data: Record<string, unknown>,
    actions: Record<string, unknown> = {}
  ): void => {
    (useSubtitleData as unknown as jest.Mock).mockReturnValue({
      files: [],
      activeFile: null,
      validationConfig: {},
      ...data,
    });
    (useSubtitleActions as unknown as jest.Mock).mockReturnValue({
      setFiles: jest.fn(),
      handleUploadFiles: jest.fn(),
      ...actions,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useAppLayoutState as unknown as jest.Mock).mockReturnValue(defaultLayout);
  });

  it("renders LandingView when there are no files", () => {
    mockSubtitleState({ files: [], activeFile: null });

    render(<MainAppContent />);

    expect(screen.getByTestId("landing-view-mock")).toBeInTheDocument();
    expect(screen.queryByTestId("app-workspace-mock")).not.toBeInTheDocument();
  });

  it("renders Workspace and Sidebar when files exist", () => {
    const file = { id: "f1", name: "test.srt", encoding: "utf-8", items: [] };
    mockSubtitleState({ files: [file], activeFile: file });

    render(<MainAppContent />);

    expect(screen.queryByTestId("landing-view-mock")).not.toBeInTheDocument();
    expect(screen.getByTestId("app-workspace-mock")).toBeInTheDocument();
    expect(screen.getByTestId("app-sidebar-mock")).toBeInTheDocument();
  });

  it("passes explicit export callbacks to AppHeader and AppWorkspace", () => {
    const file = { id: "f1", name: "test.srt", encoding: "utf-8", items: [] };
    mockSubtitleState({ files: [file], activeFile: file });

    render(<MainAppContent />);

    expect(appHeaderProps).toHaveBeenCalledWith(
      expect.objectContaining({
        onExport: expect.any(Function),
        onExportAss: expect.any(Function),
        onExportCombined: expect.any(Function),
      })
    );
    expect(appHeaderProps.mock.calls[0][0]).not.toHaveProperty("exportHook");
    expect(appWorkspaceProps).toHaveBeenCalledWith(
      expect.objectContaining({ handleExport: expect.any(Function) })
    );
  });
});
