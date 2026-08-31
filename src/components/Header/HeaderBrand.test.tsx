import { fireEvent, render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { HeaderBrand } from "./HeaderBrand";

jest.mock("lucide-react", () => ({
  PanelLeftClose: () => <span data-testid="panel-close" />,
  PanelLeftOpen: () => <span data-testid="panel-open" />,
}));

describe("HeaderBrand", () => {
  const t = translations.ru;

  it("renders brand name", () => {
    render(
      <HeaderBrand
        activeFileName={null}
        isSidebarVisible={true}
        onToggleSidebar={jest.fn()}
        t={t}
      />
    );

    expect(screen.getByText("CueSub")).toBeInTheDocument();
    expect(screen.getByText(t.noFileLoaded)).toBeInTheDocument();
  });

  it("renders sidebar toggle button with hide aria-label when visible", () => {
    const onToggleSidebar = jest.fn();
    render(
      <HeaderBrand
        activeFileName="subs.ass"
        isSidebarVisible={true}
        onToggleSidebar={onToggleSidebar}
        t={t}
      />
    );

    const toggleBtn = screen.getByRole("button", { name: t.hideSidebar });
    expect(toggleBtn).toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
  });

  it("renders sidebar toggle button with show aria-label when not visible", () => {
    render(
      <HeaderBrand
        activeFileName="subs.ass"
        isSidebarVisible={false}
        onToggleSidebar={jest.fn()}
        t={t}
      />
    );

    const toggleBtn = screen.getByRole("button", { name: t.showSidebar });
    expect(toggleBtn).toBeInTheDocument();
  });
});
