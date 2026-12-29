import { fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleFile } from "@types";
import { translations } from "@utils/i18n";

import { useSubtitleActions } from "../../features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "../../features/subtitles/context/SubtitleDataContext";
import { AppSidebar } from "./AppSidebar";

jest.mock("lucide-react", () => ({
  FileText: () => <span data-testid="file-text-icon" />,
  Plus: () => <span data-testid="plus-icon" />,
  Trash2: () => <span data-testid="trash2-icon" />,
  X: () => <span data-testid="x-icon" />,
  Settings: () => <span data-testid="settings-icon" />,
  Sliders: () => <span data-testid="sliders-icon" />,
  FolderOpen: () => <span data-testid="folder-open-icon" />,
  HelpCircle: () => <span data-testid="help-circle-icon" />,
}));

jest.mock("../../features/subtitles/context/SubtitleDataContext", () => ({
  useSubtitleData: jest.fn(),
}));

jest.mock("../../features/subtitles/context/SubtitleActionsContext", () => ({
  useSubtitleActions: jest.fn(),
}));

const mockFiles: SubtitleFile[] = [
  {
    id: "f1",
    name: "subtitles.srt",
    encoding: "utf-8",
    items: [],
  },
];

describe("AppSidebar", () => {
  const handleSwitchFile = jest.fn();
  const handleUploadFiles = jest.fn();
  const handleDeleteFile = jest.fn();
  const handleClearAllFiles = jest.fn();
  const setEncoding = jest.fn();
  const onOpenSettings = jest.fn();
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useSubtitleData as unknown as jest.Mock).mockReturnValue({
      files: mockFiles,
      activeFileId: "f1",
      encoding: "utf-8",
    });
    (useSubtitleActions as unknown as jest.Mock).mockReturnValue({
      setEncoding,
      handleSwitchFile,
      handleUploadFiles,
      handleDeleteFile,
      handleClearAllFiles,
    });
  });

  it("renders files and delegates actions to SubtitleContext", () => {
    render(
      <AppSidebar
        width={280}
        onOpenSettings={onOpenSettings}
        onClose={onClose}
        isDraggingGlobal={false}
        t={translations.ru}
      />
    );

    expect(screen.getByText("subtitles.srt")).toBeInTheDocument();

    const settingsBtn = screen.getByRole("button", {
      name: new RegExp(translations.ru.settings, "i"),
    });
    fireEvent.click(settingsBtn);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });
});
