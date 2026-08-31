import { fireEvent, render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { HeaderActions } from "./HeaderActions";

jest.mock("lucide-react", () => ({
  ChevronDown: () => <span data-testid="chevron-down" />,
  FileCode: () => <span data-testid="file-code" />,
  FileSpreadsheet: () => <span data-testid="file-spreadsheet" />,
  Globe: () => <span data-testid="globe" />,
  Layers: () => <span data-testid="layers" />,
  Moon: () => <span data-testid="moon" />,
  Sun: () => <span data-testid="sun" />,
}));

describe("HeaderActions", () => {
  const t = translations.ru;

  it("renders with appropriate aria-labels on buttons", () => {
    render(
      <HeaderActions
        hasItems={true}
        onExport={jest.fn()}
        lang="ru"
        onToggleLang={jest.fn()}
        darkMode={false}
        onToggleTheme={jest.fn()}
        t={t}
      />
    );

    const langBtn = screen.getByRole("button", { name: t.langSwitch });
    expect(langBtn).toBeInTheDocument();

    const themeBtn = screen.getByRole("button", { name: t.switchToDark });
    expect(themeBtn).toBeInTheDocument();
  });

  it("switches theme aria-label when darkMode is true", () => {
    render(
      <HeaderActions
        hasItems={false}
        onExport={jest.fn()}
        lang="ru"
        onToggleLang={jest.fn()}
        darkMode={true}
        onToggleTheme={jest.fn()}
        t={t}
      />
    );

    const themeBtn = screen.getByRole("button", { name: t.switchToLight });
    expect(themeBtn).toBeInTheDocument();
  });

  it("calls onToggleLang and onToggleTheme on click", () => {
    const onToggleLang = jest.fn();
    const onToggleTheme = jest.fn();

    render(
      <HeaderActions
        hasItems={false}
        onExport={jest.fn()}
        lang="ru"
        onToggleLang={onToggleLang}
        darkMode={false}
        onToggleTheme={onToggleTheme}
        t={t}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: t.langSwitch }));
    expect(onToggleLang).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: t.switchToDark }));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);
  });
});
