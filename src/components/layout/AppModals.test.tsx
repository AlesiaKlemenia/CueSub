import { SubtitleActionsContext } from "@features/subtitles/context/SubtitleActionsContext";
import {
  type SubtitleActionsContextType,
  type SubtitleDataContextType,
} from "@features/subtitles/context/SubtitleContext.types";
import { SubtitleDataContext } from "@features/subtitles/context/SubtitleDataContext";
import { render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { AppModals, type AppModalsProps } from "./AppModals";

const mockWarningProps = jest.fn();
const mockExportAllProps = jest.fn();

jest.mock("@components/WarningModal", () => ({
  WarningModal: (props: Record<string, unknown>) => {
    mockWarningProps(props);
    return <div data-testid="warning-modal" />;
  },
}));

jest.mock("@components/Header/ExportAllModal", () => ({
  ExportAllModal: (props: Record<string, unknown>) => {
    mockExportAllProps(props);
    return <div data-testid="export-all-modal" />;
  },
}));

describe("AppModals", () => {
  const setFileWarningModal = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderModals = (overrides: Partial<AppModalsProps> = {}): void => {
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
          <AppModals
            warningOpen={false}
            t={translations.en}
            onCloseWarning={jest.fn()}
            compositionOpen={false}
            onCloseComposition={jest.fn()}
            onSelectComposition={jest.fn()}
            nothingToExportOpen={false}
            onCloseNothingToExport={jest.fn()}
            {...overrides}
          />
        </SubtitleActionsContext.Provider>
      </SubtitleDataContext.Provider>
    );
  };

  it("renders export warning, nothing-to-export, and file warning modals plus the composition dialog", () => {
    renderModals();

    expect(screen.getAllByTestId("warning-modal")).toHaveLength(3);
    expect(screen.getByTestId("export-all-modal")).toBeInTheDocument();
    expect(screen.queryByTestId("rules-modal")).not.toBeInTheDocument();
  });

  it("passes the custom warning message and composition dialog props through", () => {
    const onCloseComposition = jest.fn();
    const onSelectComposition = jest.fn();
    const onCloseNothingToExport = jest.fn();
    renderModals({
      warningOpen: true,
      warningMessage: "Batch warning (2 files, 3 lines)",
      compositionOpen: true,
      onCloseComposition,
      onSelectComposition,
      nothingToExportOpen: true,
      onCloseNothingToExport,
    });

    const warningCall = mockWarningProps.mock.calls
      .map(([props]) => props as Record<string, unknown>)
      .find((props) => props.message === "Batch warning (2 files, 3 lines)");
    expect(warningCall?.isOpen).toBe(true);

    const nothingCall = mockWarningProps.mock.calls
      .map(([props]) => props as Record<string, unknown>)
      .find((props) => props.title === translations.en.nothingToExportTitle);
    expect(nothingCall?.isOpen).toBe(true);
    expect(nothingCall?.message).toBe(translations.en.nothingToExportDesc);
    expect(nothingCall?.closeLabel).toBe(translations.en.gotIt);

    expect(mockExportAllProps).toHaveBeenLastCalledWith(
      expect.objectContaining({
        isOpen: true,
        onClose: onCloseComposition,
        onSelect: onSelectComposition,
      })
    );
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
