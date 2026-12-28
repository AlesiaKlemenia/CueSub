import { SubtitleActionsContext } from "@features/subtitles/context/SubtitleActionsContext";
import {
  type SubtitleActionsContextType,
  type SubtitleDataContextType,
} from "@features/subtitles/context/SubtitleContext.types";
import { SubtitleDataContext } from "@features/subtitles/context/SubtitleDataContext";
import { render, screen } from "@testing-library/react";
import { type ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";

import { AppModals } from "./AppModals";

const mockRulesProps = jest.fn();
const mockWarningProps = jest.fn();

jest.mock("@components/RulesSettingsModal", () => ({
  RulesSettingsModal: (props: Record<string, unknown>) => {
    mockRulesProps(props);
    return <div data-testid="rules-modal" />;
  },
}));

jest.mock("@components/WarningModal", () => ({
  WarningModal: (props: Record<string, unknown>) => {
    mockWarningProps(props);
    return <div data-testid="warning-modal" />;
  },
}));

describe("AppModals", () => {
  const validationConfig: ValidationRulesConfig = {
    uppercaseOnly: true,
    containsTags: false,
    sovetRomantica: true,
  };
  const setValidationConfig = jest.fn();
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
      encoding: "utf-8",
      validationConfig,
      statusSort: null,
      availableStyles: [],
      availableActors: [],
      availableEffects: [],
      isAssFile: false,
      fileErrorMsg: "",
      fileWarningModal: { isOpen: true, title: "Format warning", message: "Details" },
      isUploading: false,
    };
    const actions: SubtitleActionsContextType = {
      setFiles: jest.fn(),
      setEncoding: jest.fn(),
      setValidationConfig,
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
    };

    render(
      <SubtitleDataContext.Provider value={data}>
        <SubtitleActionsContext.Provider value={actions}>
          <AppModals
            warningOpen={false}
            settingsOpen={true}
            t={translations.en}
            onCloseWarning={jest.fn()}
            onCloseSettings={jest.fn()}
          />
        </SubtitleActionsContext.Provider>
      </SubtitleDataContext.Provider>
    );
  };

  it("takes validation config and setter only from context", () => {
    renderModals();

    expect(screen.getByTestId("rules-modal")).toBeInTheDocument();
    expect(mockRulesProps).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: true,
        config: validationConfig,
        onChangeConfig: setValidationConfig,
      })
    );
  });

  it("closes the file warning modal through the context action", () => {
    renderModals();

    const fileWarningCall = mockWarningProps.mock.calls
      .map(([props]) => props as Record<string, unknown>)
      .find((props) => props.isOpen === true && props.title === "Format warning");
    expect(fileWarningCall).toBeDefined();

    (fileWarningCall?.onClose as () => void)();
    expect(setFileWarningModal).toHaveBeenCalledWith(null);
  });
});
