import { fireEvent, render, screen } from "@testing-library/react";
import { SubtitleItem } from "@types";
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
});
