import { EDITOR_DEBOUNCE_MS } from "@constants";
import { SubtitleActionsContext } from "@features/subtitles/context/SubtitleActionsContext";
import {
  type SubtitleActionsContextType,
  type SubtitleDataContextType,
  type SubtitleSelectionContextType,
} from "@features/subtitles/context/SubtitleContext.types";
import { SubtitleDataContext } from "@features/subtitles/context/SubtitleDataContext";
import { SubtitleSelectionContext } from "@features/subtitles/context/SubtitleSelectionContext";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleEditorPatch, type SubtitleFile, type SubtitleItem } from "@types";
import { translations, type TranslationSchema } from "@utils/i18n";
import { type FC, StrictMode } from "react";

import { SubtitleEditor as RealSubtitleEditor } from "./SubtitleEditor";

jest.mock("lucide-react", () => ({
  Sparkles: () => <span data-testid="sparkles-icon" />,
}));

const mockItem: SubtitleItem = {
  id: "sub-1",
  index: 1,
  startTime: "00:01:00.000",
  endTime: "00:01:05.000",
  style: "Default",
  actor: "Actor 1",
  effect: "",
  content: "Original Content",
  status: "normal",
  manualDecision: "none",
};

const nextItem: SubtitleItem = {
  id: "sub-2",
  index: 2,
  startTime: "00:02:00.000",
  endTime: "00:02:05.000",
  style: "Default",
  actor: "",
  effect: "",
  content: "Item 2 Content",
  status: "normal",
  manualDecision: "none",
};

interface EditorProps {
  item: SubtitleItem | null;
  onSave: (sourceItemId: string, patch: SubtitleEditorPatch) => void;
  onClearTags: () => void;
  availableStyles: string[];
  availableActors: string[];
  availableEffects: string[];
  isAssFile: boolean;
  hasSelectedItems: boolean;
  historyRevision: number;
  t: TranslationSchema;
}

function makeProps(overrides: Partial<EditorProps> = {}): EditorProps {
  return {
    item: mockItem,
    onSave: jest.fn(),
    onClearTags: jest.fn(),
    availableStyles: ["Default", "Sign", "Signs"],
    availableActors: ["Actor 1", "Actor 2"],
    availableEffects: ["Fade", "Banner"],
    isAssFile: true,
    hasSelectedItems: true,
    historyRevision: 0,
    t: translations.ru,
    ...overrides,
  };
}

const SubtitleEditor: FC<EditorProps> = (props) => {
  const activeFile: SubtitleFile | null = props.item
    ? { id: "file-1", name: "test.ass", items: [props.item] }
    : null;
  const selectedItemId = props.item?.id ?? null;
  const gridActions = {
    setSelectedItemId: jest.fn(),
    setSelectedItemIds: jest.fn(),
    setAnchorItemId: jest.fn(),
    setIsMouseSelecting: jest.fn(),
    handleRowMouseDown: jest.fn(),
    handleRowMouseEnter: jest.fn(),
    resetSelection: jest.fn(),
  };

  const selection: SubtitleSelectionContextType = {
    selectedItemId,
    selectedItemIds: props.hasSelectedItems ? [selectedItemId ?? "selected-item"] : [],
    anchorItemId: null,
    isMouseSelecting: false,
    ...gridActions,
  };

  const data: SubtitleDataContextType = {
    files: activeFile ? [activeFile] : [],
    activeFileId: activeFile?.id ?? null,
    activeFile,
    activeItem: props.item,
    statusSort: null,
    availableStyles: props.availableStyles,
    availableActors: props.availableActors,
    availableEffects: props.availableEffects,
    isAssFile: props.isAssFile,
    fileErrorMsg: "",
    fileWarningModal: null,
    isUploading: false,
    canUndo: props.historyRevision > 0,
    canRedo: false,
    historyRevision: props.historyRevision,
  };

  const actions: SubtitleActionsContextType = {
    setStatusSort: jest.fn(),
    setFileErrorMsg: jest.fn(),
    setFileWarningModal: jest.fn(),
    setIsUploading: jest.fn(),
    handleUploadFiles: jest.fn(),
    handleDeleteFile: jest.fn(),
    handleSwitchFile: jest.fn(),
    handleClearAllFiles: jest.fn(),
    handleToggleStatus: jest.fn(),
    handleConfirmRow: jest.fn(),
    handleIgnoreRow: jest.fn(),
    handleSaveEditor: props.onSave,
    handleClearTags: props.onClearTags,
    commitFileChange: jest.fn(),
    confirmExportConversion: jest.fn(),
    handleUndo: jest.fn(),
    handleRedo: jest.fn(),
  };

  return (
    <SubtitleDataContext.Provider value={data}>
      <SubtitleSelectionContext.Provider value={selection}>
        <SubtitleActionsContext.Provider value={actions}>
          <RealSubtitleEditor t={props.t} />
        </SubtitleActionsContext.Provider>
      </SubtitleSelectionContext.Provider>
    </SubtitleDataContext.Provider>
  );
};

describe("SubtitleEditor", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it("accumulates changes when multiple fields are edited quickly and saves them together", () => {
    const props = makeProps();
    render(<SubtitleEditor {...props} />);

    const startTimeInput = screen.getByLabelText(translations.ru.startTime);
    const contentInput = screen.getByLabelText(translations.ru.content);

    fireEvent.change(startTimeInput, { target: { value: "00:02:00.000" } });
    fireEvent.change(contentInput, { target: { value: "Updated Content" } });

    expect(props.onSave).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(props.onSave).toHaveBeenCalledTimes(1);
    expect(props.onSave).toHaveBeenCalledWith("sub-1", {
      startTime: "00:02:00.000",
      content: "Updated Content",
    });
  });

  it("flushes pending changes for the previous item when item id changes before debounce", () => {
    const props = makeProps();
    const { rerender } = render(<SubtitleEditor {...props} />);

    const contentInput = screen.getByLabelText(translations.ru.content);
    fireEvent.change(contentInput, { target: { value: "Unsaved edit on item 1" } });

    rerender(<SubtitleEditor {...props} item={nextItem} />);

    expect(props.onSave).toHaveBeenCalledTimes(1);
    expect(props.onSave).toHaveBeenCalledWith("sub-1", {
      content: "Unsaved edit on item 1",
    });
    expect(screen.getByDisplayValue("Item 2 Content")).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(props.onSave).toHaveBeenCalledTimes(1);
  });

  it("flushes pending changes on unmount", () => {
    const props = makeProps();
    const { unmount } = render(<SubtitleEditor {...props} />);

    fireEvent.change(screen.getByLabelText(translations.ru.content), {
      target: { value: "Edit before unmount" },
    });

    unmount();

    expect(props.onSave).toHaveBeenCalledTimes(1);
    expect(props.onSave).toHaveBeenCalledWith("sub-1", { content: "Edit before unmount" });
  });

  it("does not call onSave on StrictMode remount or unmount without pending changes", () => {
    const props = makeProps();
    const { unmount } = render(
      <StrictMode>
        <SubtitleEditor {...props} />
      </StrictMode>
    );

    unmount();

    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("syncs external item changes when no field has a pending edit", () => {
    const props = makeProps();
    const { rerender } = render(<SubtitleEditor {...props} />);

    const updatedItem: SubtitleItem = {
      ...mockItem,
      style: "Sign",
      content: "Cleared content",
    };
    rerender(<SubtitleEditor {...props} item={updatedItem} />);

    expect(screen.getByLabelText(translations.ru.style)).toHaveValue("Sign");
    expect(screen.getByLabelText(translations.ru.content)).toHaveValue("Cleared content");
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("keeps a pending field untouched while syncing other external changes", () => {
    const props = makeProps();
    const { rerender } = render(<SubtitleEditor {...props} />);

    fireEvent.change(screen.getByLabelText(translations.ru.content), {
      target: { value: "Typing..." },
    });

    const updatedItem: SubtitleItem = {
      ...mockItem,
      style: "Sign",
      content: "External change",
    };
    rerender(<SubtitleEditor {...props} item={updatedItem} />);

    expect(screen.getByLabelText(translations.ru.style)).toHaveValue("Sign");
    expect(screen.getByLabelText(translations.ru.content)).toHaveValue("Typing...");

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(props.onSave).toHaveBeenCalledTimes(1);
    expect(props.onSave).toHaveBeenCalledWith("sub-1", { content: "Typing..." });
  });

  it("cancels an active debounce on external undo and shows the restored item without saving", () => {
    const props = makeProps();
    const { rerender } = render(<SubtitleEditor {...props} />);

    const contentInput = screen.getByLabelText(translations.ru.content);
    fireEvent.change(contentInput, { target: { value: "Draft that will be undone" } });
    expect(contentInput).toHaveValue("Draft that will be undone");

    // External undo restores the previous item and bumps historyRevision.
    rerender(
      <SubtitleEditor
        {...props}
        item={{ ...mockItem, content: "Restored Content" }}
        historyRevision={1}
      />
    );

    expect(contentInput).toHaveValue("Restored Content");

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });
    expect(props.onSave).not.toHaveBeenCalled();

    // Unmounting also must not flush the discarded draft.
    rerender(<SubtitleEditor {...props} item={null} historyRevision={1} />);
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("still syncs pending drafts on ordinary external updates with the same history revision", () => {
    const props = makeProps();
    const { rerender } = render(<SubtitleEditor {...props} />);

    const contentInput = screen.getByLabelText(translations.ru.content);
    fireEvent.change(contentInput, { target: { value: "Draft survives status toggle" } });

    rerender(
      <SubtitleEditor
        {...props}
        item={{ ...mockItem, status: "confirmed_sign", manualDecision: "confirmed_sign" }}
      />
    );
    expect(contentInput).toHaveValue("Draft survives status toggle");

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });
    expect(props.onSave).toHaveBeenCalledWith("sub-1", { content: "Draft survives status toggle" });
  });

  it.each(["99:99:99.999", "12:34"])(
    "does not save invalid timecode %s, shows an accessible error, and saves the correction",
    (invalidValue) => {
      const props = makeProps();
      render(<SubtitleEditor {...props} />);

      const startTimeInput = screen.getByLabelText(translations.ru.startTime);
      fireEvent.change(startTimeInput, { target: { value: invalidValue } });

      expect(startTimeInput).toHaveAttribute("aria-invalid", "true");
      const error = screen.getByRole("alert");
      expect(error).toHaveTextContent(translations.ru.timecodeFormatError);
      expect(startTimeInput).toHaveAttribute("aria-describedby", error.id);

      act(() => {
        jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
      });
      expect(props.onSave).not.toHaveBeenCalled();

      fireEvent.change(startTimeInput, { target: { value: "00:03:00.000" } });

      expect(startTimeInput).toHaveAttribute("aria-invalid", "false");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
      });
      expect(props.onSave).toHaveBeenCalledWith("sub-1", { startTime: "00:03:00.000" });
    }
  );

  it("saves valid fields while an invalid timecode remains local", () => {
    const props = makeProps();
    render(<SubtitleEditor {...props} />);

    const startTimeInput = screen.getByLabelText(translations.ru.startTime);
    fireEvent.change(startTimeInput, { target: { value: "99:99:99.999" } });
    fireEvent.change(screen.getByLabelText(translations.ru.content), {
      target: { value: "Valid content" },
    });

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(props.onSave).toHaveBeenCalledTimes(1);
    expect(props.onSave).toHaveBeenCalledWith("sub-1", { content: "Valid content" });
    expect(startTimeInput).toHaveValue("99:99:99.999");
  });

  it("does not save an invalid end timecode", () => {
    const props = makeProps();
    render(<SubtitleEditor {...props} />);

    const endTimeInput = screen.getByLabelText(translations.ru.endTime);
    fireEvent.change(endTimeInput, { target: { value: "00:60:00.000" } });

    expect(endTimeInput).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("keeps multiline content in a textarea and saves newlines", () => {
    const props = makeProps();
    render(<SubtitleEditor {...props} />);

    const contentInput = screen.getByLabelText(translations.ru.content);
    expect(contentInput.tagName).toBe("TEXTAREA");
    expect(contentInput).toHaveAttribute("rows", "1");

    fireEvent.change(contentInput, { target: { value: "Line 1\nLine 2" } });

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(props.onSave).toHaveBeenCalledWith("sub-1", { content: "Line 1\nLine 2" });
    expect(contentInput).toHaveValue("Line 1\nLine 2");
  });

  it("associates every field with a label", () => {
    const props = makeProps();
    render(<SubtitleEditor {...props} />);

    for (const label of [
      translations.ru.startTime,
      translations.ru.endTime,
      translations.ru.style,
      translations.ru.actor,
      translations.ru.effect,
      translations.ru.content,
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("sends only edited fields and does not revert an external status change during typing", () => {
    const props = makeProps({
      item: { ...mockItem, status: "suspected" },
    });
    const { rerender } = render(<SubtitleEditor {...props} />);

    const contentInput = screen.getByLabelText(translations.ru.content);
    fireEvent.change(contentInput, { target: { value: "Draft content" } });

    const externallyUpdatedItem: SubtitleItem = {
      ...mockItem,
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    };
    rerender(<SubtitleEditor {...props} item={externallyUpdatedItem} />);

    expect(contentInput).toHaveValue("Draft content");

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(props.onSave).toHaveBeenCalledTimes(1);
    expect(props.onSave).toHaveBeenCalledWith("sub-1", { content: "Draft content" });
    const savedPatch = (props.onSave as jest.Mock).mock.calls[0][1];
    expect(savedPatch).not.toHaveProperty("status");
    expect(savedPatch).not.toHaveProperty("manualDecision");
  });

  it("renders Actor and Effect selects for ASS file and triggers change on select", () => {
    const props = makeProps();
    render(<SubtitleEditor {...props} />);

    const selects = screen.getAllByRole("combobox");
    // [0] Style, [1] Actor, [2] Effect
    expect(selects).toHaveLength(3);

    const actorSelect = selects[1]!;
    fireEvent.change(actorSelect, { target: { value: "Actor 2" } });

    const effectSelect = selects[2]!;
    fireEvent.change(effectSelect, { target: { value: "Banner" } });

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(props.onSave).toHaveBeenCalledWith("sub-1", {
      actor: "Actor 2",
      effect: "Banner",
    });
  });

  it("renders disabled inputs for Style, Actor, Effect when isAssFile is false", () => {
    const props = makeProps({
      availableStyles: [],
      availableActors: [],
      availableEffects: [],
      isAssFile: false,
    });
    render(<SubtitleEditor {...props} />);

    const disabledInputs = screen.getAllByPlaceholderText("N/A");
    expect(disabledInputs).toHaveLength(3);
    for (const input of disabledInputs) {
      expect(input).toBeDisabled();
    }
  });

  it("disables Clear Tags when there is no active item and no selection", () => {
    const props = makeProps({
      item: null,
      hasSelectedItems: false,
    });
    render(<SubtitleEditor {...props} />);

    expect(screen.getByTitle(translations.ru.clearTagsBtn)).toBeDisabled();
  });

  it("enables Clear Tags when rows are selected even without an active item", () => {
    const props = makeProps({
      item: null,
      hasSelectedItems: true,
    });
    render(<SubtitleEditor {...props} />);

    const button = screen.getByTitle(translations.ru.clearTagsBtn);
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    expect(props.onClearTags).toHaveBeenCalledTimes(1);
  });
});
