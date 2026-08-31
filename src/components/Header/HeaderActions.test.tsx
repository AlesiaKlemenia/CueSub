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

  it("supports keyboard navigation in export dropdown", () => {
    const onExport = jest.fn();
    const onExportAss = jest.fn();
    const onExportCombined = jest.fn();

    render(
      <HeaderActions
        hasItems={true}
        onExport={onExport}
        onExportAss={onExportAss}
        onExportCombined={onExportCombined}
        lang="ru"
        onToggleLang={jest.fn()}
        darkMode={false}
        onToggleTheme={jest.fn()}
        t={t}
      />
    );

    const exportBtn = screen.getByRole("button", { name: new RegExp(t.exportMainButton, "i") });
    expect(exportBtn).toHaveAttribute("aria-haspopup", "menu");
    expect(exportBtn).toHaveAttribute("aria-expanded", "false");

    // Press ArrowDown to open menu
    fireEvent.keyDown(exportBtn, { key: "ArrowDown" });
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(exportBtn).toHaveAttribute("aria-expanded", "true");

    const menuItems = screen.getAllByRole("menuitem");
    expect(menuItems).toHaveLength(3);

    // Arrow down moves focus through items
    fireEvent.keyDown(exportBtn, { key: "ArrowDown" });
    expect(document.activeElement).toBe(menuItems[0]);

    fireEvent.keyDown(exportBtn, { key: "ArrowDown" });
    expect(document.activeElement).toBe(menuItems[1]);

    fireEvent.keyDown(exportBtn, { key: "ArrowUp" });
    expect(document.activeElement).toBe(menuItems[0]);

    // Escape closes dropdown and refocuses button
    fireEvent.keyDown(exportBtn, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(exportBtn);
  });
});
