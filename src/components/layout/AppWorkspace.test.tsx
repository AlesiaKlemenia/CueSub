import { render, screen } from "@testing-library/react";
import { SubtitleFile } from "@types";
import { translations } from "@utils/i18n";

import { useSubtitles } from "../../features/subtitles/context/SubtitleContext";
import { AppWorkspace } from "./AppWorkspace";

jest.mock("@components/SubtitleEditor", () => ({
  SubtitleEditor: () => <div data-testid="subtitle-editor-mock">Editor Mock</div>,
}));

jest.mock("@features/subtitles/components/SubtitleTableContainer", () => ({
  SubtitleTableContainer: () => <div data-testid="subtitle-table-mock">Table Mock</div>,
}));

jest.mock("../../features/subtitles/context/SubtitleContext", () => ({
  useSubtitles: jest.fn(),
}));

const mockFile: SubtitleFile = {
  id: "file-1",
  name: "test.ass",
  encoding: "utf-8",
  items: [],
};

describe("AppWorkspace", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useSubtitles as unknown as jest.Mock).mockReturnValue({
      activeFile: mockFile,
      activeFileId: "file-1",
      activeItem: null,
      selectedItemId: null,
      selectedItemIds: [],
      anchorItemId: null,
      isAssFile: true,
      validationConfig: {},
      statusSort: null,
      availableStyles: [],
      availableActors: [],
      availableEffects: [],
      setStatusSort: jest.fn(),
      setSelectedItemId: jest.fn(),
      setSelectedItemIds: jest.fn(),
      handleSaveEditor: jest.fn(),
      handleDeleteFile: jest.fn(),
      handleRowMouseDown: jest.fn(),
      handleRowMouseEnter: jest.fn(),
      handleToggleStatus: jest.fn(),
      handleConfirmRow: jest.fn(),
      handleIgnoreRow: jest.fn(),
    });
  });

  it("renders SubtitleEditor and SubtitleTableContainer connected to context", () => {
    render(
      <AppWorkspace
        sidebarVisible={true}
        t={translations.ru}
        handleExport={jest.fn()}
        handleClearAllTags={jest.fn()}
      />
    );

    expect(screen.getByTestId("subtitle-editor-mock")).toBeInTheDocument();
    expect(screen.getByTestId("subtitle-table-mock")).toBeInTheDocument();
  });
});
