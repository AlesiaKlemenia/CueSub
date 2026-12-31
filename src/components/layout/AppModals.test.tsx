import { SubtitleActionsContext } from "@features/subtitles/context/SubtitleActionsContext";
import {
  type SubtitleActionsContextType,
  type SubtitleDataContextType,
} from "@features/subtitles/context/SubtitleContext.types";
import { SubtitleDataContext } from "@features/subtitles/context/SubtitleDataContext";
import { render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { AppModals } from "./AppModals";

const mockWarningProps = jest.fn();

jest.mock("@components/WarningModal", () => ({
  WarningModal: (props: Record<string, unknown>) => {
    mockWarningProps(props);
    return <div data-testid="warning-modal" />;
  },
}));

describe("AppModals", () => {
  const setFileWarningModal = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderModals = (): void => {
    const data: SubtitleDataContextType = {
      files: [],
      activeFileId: null,
      activeFile: null,
      activeItem: null,
      statusSort: null,
      availableStyles: [],
      availableActors: [],
      availableEffects: [],
      isAssFile: false,
      fileErrorMsg: "",
      fileWarningModal: { isOpen: true, title: "Format warning", message: "Details" },
      isUploading: false,
      canUndo: false,
      canRedo: false,
      historyRevision: 0,
    };
    const actions: SubtitleActionsContextType = {
      setStatusSort: jest.fn(),
      setFileErrorMsg: jest.fn(),
      setFileWarningModal,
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
      commitFileChange: jest.fn(),
      confirmExportConversion: jest.fn(),
      handleUndo: jest.fn(),
      handleRedo: jest.fn(),
    };

    render(
      <SubtitleDataContext.Provider value={data}>
        <SubtitleActionsContext.Provider value={actions}>
          <AppModals warningOpen={false} t={translations.en} onCloseWarning={jest.fn()} />
        </SubtitleActionsContext.Provider>
      </SubtitleDataContext.Provider>
    );
  };

  it("renders export warning and file warning modals without rules settings", () => {
    renderModals();

    expect(screen.getAllByTestId("warning-modal")).toHaveLength(2);
    expect(screen.queryByTestId("rules-modal")).not.toBeInTheDocument();
  });

  it("closes the file warning modal through the context action", () => {
    renderModals();

    const fileWarningCall = mockWarningProps.mock.calls
      .map(([props]) => props as Record<string, unknown>)
      .find((props) => props.isOpen === true && props.title === "Format warning");
    expect(fileWarningCall).toBeDefined();

    const onClose = fileWarningCall?.["onClose"];
    expect(typeof onClose).toBe("function");
    if (typeof onClose === "function") {
      onClose();
    }
    expect(setFileWarningModal).toHaveBeenCalledWith(null);
  });
});
