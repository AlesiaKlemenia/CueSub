import { EDITOR_DEBOUNCE_MS } from "@constants";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { SubtitleItem } from "@types";
import { translations } from "@utils/i18n";

import { SubtitleEditor } from "./SubtitleEditor";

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
    const handleSave = jest.fn();
    const handleClearTags = jest.fn();

    render(
      <SubtitleEditor
        item={mockItem}
        onSave={handleSave}
        onClearTags={handleClearTags}
        availableStyles={["Default", "Sign"]}
        availableActors={["Actor 1", "Actor 2"]}
        availableEffects={["Fade", "Banner"]}
        isAssFile={true}
        hasSelectedItems={true}
        t={translations.ru}
      />
    );

    const startTimeInput = screen.getByDisplayValue("00:01:00.000");
    const contentInput = screen.getByDisplayValue("Original Content");

    fireEvent.change(startTimeInput, { target: { value: "00:02:00.000" } });
    fireEvent.change(contentInput, { target: { value: "Updated Content" } });

    expect(handleSave).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(handleSave).toHaveBeenCalledTimes(1);
    expect(handleSave).toHaveBeenCalledWith("sub-1", {
      startTime: "00:02:00.000",
      content: "Updated Content",
    });
  });

  // Characterization (этап 0): фиксирует текущий баг — правка, не успевшая пройти debounce,
  // теряется при переключении на другую строку. Этап 2 перепишет тест: flush старой строки.
  it("resets pending changes when item id changes before debounce triggers", () => {
    const handleSave = jest.fn();
    const handleClearTags = jest.fn();

    const { rerender } = render(
      <SubtitleEditor
        item={mockItem}
        onSave={handleSave}
        onClearTags={handleClearTags}
        availableStyles={["Default", "Sign"]}
        availableActors={["Actor 1", "Actor 2"]}
        availableEffects={["Fade", "Banner"]}
        isAssFile={true}
        hasSelectedItems={true}
        t={translations.ru}
      />
    );

    const contentInput = screen.getByDisplayValue("Original Content");
    fireEvent.change(contentInput, { target: { value: "Unsaved edit on item 1" } });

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

    rerender(
      <SubtitleEditor
        item={nextItem}
        onSave={handleSave}
        onClearTags={handleClearTags}
        availableStyles={["Default", "Sign"]}
        availableActors={["Actor 1", "Actor 2"]}
        availableEffects={["Fade", "Banner"]}
        isAssFile={true}
        hasSelectedItems={true}
        t={translations.ru}
      />
    );

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(handleSave).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("Item 2 Content")).toBeInTheDocument();
  });

  it("renders Actor and Effect selects for ASS file and triggers change on select", () => {
    const handleSave = jest.fn();
    const handleClearTags = jest.fn();

    render(
      <SubtitleEditor
        item={mockItem}
        onSave={handleSave}
        onClearTags={handleClearTags}
        availableStyles={["Default", "Sign"]}
        availableActors={["Actor 1", "Actor 2"]}
        availableEffects={["Fade", "Banner"]}
        isAssFile={true}
        hasSelectedItems={true}
        t={translations.ru}
      />
    );

    const selects = screen.getAllByRole("combobox");
    // [0] Style, [1] Actor, [2] Effect
    expect(selects).toHaveLength(3);

    const actorSelect = selects[1];
    fireEvent.change(actorSelect, { target: { value: "Actor 2" } });

    const effectSelect = selects[2];
    fireEvent.change(effectSelect, { target: { value: "Banner" } });

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(handleSave).toHaveBeenCalledWith("sub-1", {
      actor: "Actor 2",
      effect: "Banner",
    });
  });

  it("renders disabled inputs for Style, Actor, Effect when isAssFile is false", () => {
    const handleSave = jest.fn();
    const handleClearTags = jest.fn();

    render(
      <SubtitleEditor
        item={mockItem}
        onSave={handleSave}
        onClearTags={handleClearTags}
        availableStyles={[]}
        availableActors={[]}
        availableEffects={[]}
        isAssFile={false}
        hasSelectedItems={true}
        t={translations.ru}
      />
    );

    const disabledInputs = screen.getAllByPlaceholderText("N/A");
    expect(disabledInputs).toHaveLength(3);
    for (const input of disabledInputs) {
      expect(input).toBeDisabled();
    }
  });

  it("disables Clear Tags when there is no active item and no selection", () => {
    render(
      <SubtitleEditor
        item={null}
        onSave={jest.fn()}
        onClearTags={jest.fn()}
        availableStyles={[]}
        availableActors={[]}
        availableEffects={[]}
        isAssFile={false}
        hasSelectedItems={false}
        t={translations.ru}
      />
    );

    expect(screen.getByTitle(translations.ru.clearTagsBtn)).toBeDisabled();
  });

  it("enables Clear Tags when rows are selected even without an active item", () => {
    const handleClearTags = jest.fn();
    render(
      <SubtitleEditor
        item={null}
        onSave={jest.fn()}
        onClearTags={handleClearTags}
        availableStyles={[]}
        availableActors={[]}
        availableEffects={[]}
        isAssFile={false}
        hasSelectedItems={true}
        t={translations.ru}
      />
    );

    const button = screen.getByTitle(translations.ru.clearTagsBtn);
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    expect(handleClearTags).toHaveBeenCalledTimes(1);
  });
});
