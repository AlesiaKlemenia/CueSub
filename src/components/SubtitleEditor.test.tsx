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
        isAssFile={true}
        hasActiveFile={true}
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
    expect(handleSave).toHaveBeenCalledWith({
      ...mockItem,
      startTime: "00:02:00.000",
      content: "Updated Content",
    });
  });

  it("resets pending changes when item id changes before debounce triggers", () => {
    const handleSave = jest.fn();
    const handleClearTags = jest.fn();

    const { rerender } = render(
      <SubtitleEditor
        item={mockItem}
        onSave={handleSave}
        onClearTags={handleClearTags}
        availableStyles={["Default", "Sign"]}
        isAssFile={true}
        hasActiveFile={true}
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
    };

    rerender(
      <SubtitleEditor
        item={nextItem}
        onSave={handleSave}
        onClearTags={handleClearTags}
        availableStyles={["Default", "Sign"]}
        isAssFile={true}
        hasActiveFile={true}
        t={translations.ru}
      />
    );

    act(() => {
      jest.advanceTimersByTime(EDITOR_DEBOUNCE_MS);
    });

    expect(handleSave).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("Item 2 Content")).toBeInTheDocument();
  });
});
