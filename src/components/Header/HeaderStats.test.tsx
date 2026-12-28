import { fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleItem } from "@types";
import { translations } from "@utils/i18n";

import { HeaderStats } from "./HeaderStats";

const mockItems: SubtitleItem[] = [
  {
    id: "1",
    index: 1,
    startTime: "00:00:01",
    endTime: "00:00:02",
    style: "Default",
    actor: "",
    effect: "",
    content: "Sign text",
    status: "confirmed_sign",
    manualDecision: "none",
  },
  {
    id: "2",
    index: 2,
    startTime: "00:00:03",
    endTime: "00:00:04",
    style: "Default",
    actor: "",
    effect: "",
    content: "Suspected text",
    status: "suspected",
    manualDecision: "none",
  },
  {
    id: "3",
    index: 3,
    startTime: "00:00:05",
    endTime: "00:00:06",
    style: "Default",
    actor: "",
    effect: "",
    content: "Normal text",
    status: "normal",
    manualDecision: "none",
  },
];

describe("HeaderStats", () => {
  const onSortChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders null when items is empty", () => {
    const { container } = render(
      <HeaderStats items={[]} activeSort={null} onSortChange={onSortChange} t={translations.ru} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("calculates and displays total, confirmed and suspected counts correctly", () => {
    render(
      <HeaderStats
        items={mockItems}
        activeSort={null}
        onSortChange={onSortChange}
        t={translations.ru}
      />
    );

    expect(screen.getByText(/Всего: 3/i)).toBeInTheDocument();
    expect(screen.getByText(/Надписи: 1/i)).toBeInTheDocument();
    expect(screen.getByText(/Подозрительные: 1/i)).toBeInTheDocument();
  });

  it("triggers onSortChange when clicking sort buttons", () => {
    render(
      <HeaderStats
        items={mockItems}
        activeSort={null}
        onSortChange={onSortChange}
        t={translations.ru}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Надписи: 1/i }));
    expect(onSortChange).toHaveBeenCalledWith("confirmed_sign");

    fireEvent.click(screen.getByRole("button", { name: /Подозрительные: 1/i }));
    expect(onSortChange).toHaveBeenCalledWith("suspected");
  });
});
