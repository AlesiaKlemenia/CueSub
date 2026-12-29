import { render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { useSubtitleActions } from "../../features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "../../features/subtitles/context/SubtitleDataContext";
import { AppWorkspace } from "./AppWorkspace";

jest.mock("@components/SubtitleEditor", () => ({
  SubtitleEditor: () => <div data-testid="subtitle-editor-mock">Editor Mock</div>,
}));

jest.mock("@features/subtitles/components/SubtitleTableContainer", () => ({
  SubtitleTableContainer: () => <div data-testid="subtitle-table-mock">Table Mock</div>,
}));

jest.mock("../../features/subtitles/context/SubtitleDataContext", () => ({
  useSubtitleData: jest.fn(),
}));

jest.mock("../../features/subtitles/context/SubtitleActionsContext", () => ({
  useSubtitleActions: jest.fn(),
}));

describe("AppWorkspace", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useSubtitleData as unknown as jest.Mock).mockReturnValue({
      activeFileId: "file-1",
    });
    (useSubtitleActions as unknown as jest.Mock).mockReturnValue({
      handleDeleteFile: jest.fn(),
    });
  });

  it("renders SubtitleEditor and SubtitleTableContainer in the layout", () => {
    render(<AppWorkspace sidebarVisible={true} t={translations.ru} handleExport={jest.fn()} />);

    expect(screen.getByTestId("subtitle-editor-mock")).toBeInTheDocument();
    expect(screen.getByTestId("subtitle-table-mock")).toBeInTheDocument();
  });
});
