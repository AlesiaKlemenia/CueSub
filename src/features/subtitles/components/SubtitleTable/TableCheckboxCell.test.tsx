import { fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleItem } from "@types";
import { translations } from "@utils/i18n";

import { TableCheckboxCell } from "./TableCheckboxCell";

const item: SubtitleItem = {
  id: "item-1",
  index: 1,
  startTime: "00:00:01.000",
  endTime: "00:00:02.000",
  style: "Default",
  actor: "",
  effect: "",
  content: "Hello",
  status: "normal",
  manualDecision: "none",
};

describe("TableCheckboxCell", () => {
  it("uses localized aria-label from translations", () => {
    const onToggleStatus = jest.fn();
    const { rerender } = render(
      <TableCheckboxCell item={item} onToggleStatus={onToggleStatus} t={translations.ru} />
    );

    const ruCheckbox = screen.getByRole("checkbox", { name: translations.ru.toggleSignStatus });
    expect(ruCheckbox).toBeInTheDocument();

    fireEvent.click(ruCheckbox, { shiftKey: true });
    expect(onToggleStatus).toHaveBeenCalledWith("item-1", true);

    rerender(<TableCheckboxCell item={item} onToggleStatus={onToggleStatus} t={translations.en} />);

    expect(
      screen.getByRole("checkbox", { name: translations.en.toggleSignStatus })
    ).toBeInTheDocument();
  });

  it("toggles from onChange and passes Shift state only for range clicks", () => {
    const onToggleStatus = jest.fn();
    render(<TableCheckboxCell item={item} onToggleStatus={onToggleStatus} t={translations.en} />);

    const checkbox = screen.getByRole("checkbox", { name: translations.en.toggleSignStatus });
    expect(checkbox.className).toContain("focus-visible:ring-2");
    expect(checkbox.className).toContain("focus-visible:ring-primary");

    fireEvent.click(checkbox);
    expect(onToggleStatus).toHaveBeenLastCalledWith("item-1", false);

    fireEvent.click(checkbox, { shiftKey: true });
    expect(onToggleStatus).toHaveBeenLastCalledWith("item-1", true);
    expect(onToggleStatus).toHaveBeenCalledTimes(2);
  });

  it("toggles with keyboard Space without Shift", () => {
    const onToggleStatus = jest.fn();
    render(<TableCheckboxCell item={item} onToggleStatus={onToggleStatus} t={translations.en} />);

    const checkbox = screen.getByRole("checkbox", { name: translations.en.toggleSignStatus });
    fireEvent.keyDown(checkbox, { key: " " });
    // Browsers synthesize a click (and change) after pressing Space on a checkbox.
    fireEvent.click(checkbox);

    expect(onToggleStatus).toHaveBeenCalledTimes(1);
    expect(onToggleStatus).toHaveBeenCalledWith("item-1", false);
  });
});
