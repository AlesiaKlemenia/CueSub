import { render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { useSubtitles } from "../../features/subtitles/context/SubtitleContext";
import { useAppLayoutState } from "../../hooks/useAppLayoutState";
import { MainAppContent } from "./MainAppContent";

jest.mock("lucide-react", () => ({
  UploadCloud: () => <span data-testid="upload-cloud-icon" />,
}));

jest.mock("../../features/subtitles/context/SubtitleContext", () => ({
  useSubtitles: jest.fn(),
}));

jest.mock("../../hooks/useAppLayoutState", () => ({
  useAppLayoutState: jest.fn(),
}));

jest.mock("@components/Header/AppHeader", () => ({
  AppHeader: () => <div data-testid="app-header-mock">Header</div>,
}));

jest.mock("@components/Sidebar/AppSidebar", () => ({
  AppSidebar: () => <div data-testid="app-sidebar-mock">Sidebar</div>,
}));

jest.mock("@components/layout/AppWorkspace", () => ({
  AppWorkspace: () => <div data-testid="app-workspace-mock">Workspace</div>,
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

  beforeEach(() => {
    jest.clearAllMocks();
    (useAppLayoutState as unknown as jest.Mock).mockReturnValue(defaultLayout);
  });

  it("renders LandingView when there are no files", () => {
    (useSubtitles as unknown as jest.Mock).mockReturnValue({
      files: [],
      setFiles: jest.fn(),
      activeFile: null,
      selectedItemIds: [],
      validationConfig: {},
      handleUploadFiles: jest.fn(),
    });

    render(<MainAppContent />);

    expect(screen.getByTestId("landing-view-mock")).toBeInTheDocument();
    expect(screen.queryByTestId("app-workspace-mock")).not.toBeInTheDocument();
  });

  it("renders Workspace and Sidebar when files exist", () => {
    (useSubtitles as unknown as jest.Mock).mockReturnValue({
      files: [{ id: "f1", name: "test.srt", encoding: "utf-8", items: [] }],
      setFiles: jest.fn(),
      activeFile: { id: "f1", name: "test.srt", encoding: "utf-8", items: [] },
      selectedItemIds: [],
      validationConfig: {},
      handleUploadFiles: jest.fn(),
    });

    render(<MainAppContent />);

    expect(screen.queryByTestId("landing-view-mock")).not.toBeInTheDocument();
    expect(screen.getByTestId("app-workspace-mock")).toBeInTheDocument();
    expect(screen.getByTestId("app-sidebar-mock")).toBeInTheDocument();
  });
});
