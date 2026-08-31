import { render, screen } from "@testing-library/react";

import { KbdShortcut } from "./KbdShortcut";
import { KbdShortcutBar } from "./KbdShortcutBar";

describe("KbdShortcut & KbdShortcutBar", () => {
  describe("KbdShortcut", () => {
    it("renders shortcut and label correctly", () => {
      render(<KbdShortcut shortcut="Ctrl+E" label="Export" />);

      expect(screen.getByText("Ctrl+E")).toBeInTheDocument();
      expect(screen.getByText("Export")).toBeInTheDocument();
    });

    it("applies custom classNames", () => {
      render(
        <KbdShortcut
          shortcut="Space"
          label="Toggle Status"
          className="custom-container"
          labelClassName="custom-label"
        />
      );

      const labelEl = screen.getByText("Toggle Status");
      expect(labelEl).toHaveClass("custom-label");
    });
  });

  describe("KbdShortcutBar", () => {
    it("renders a list of shortcuts", () => {
      const shortcuts = [
        { shortcut: "⇅ Keys", label: "Navigate" },
        { shortcut: "Space", label: "Toggle Status" },
        { shortcut: "Ctrl+Alt+T", label: "Clear Tags" },
        { shortcut: "Ctrl+E", label: "Export" },
      ];

      render(<KbdShortcutBar shortcuts={shortcuts} />);

      expect(screen.getByText("⇅ Keys")).toBeInTheDocument();
      expect(screen.getByText("Navigate")).toBeInTheDocument();
      expect(screen.getByText("Space")).toBeInTheDocument();
      expect(screen.getByText("Toggle Status")).toBeInTheDocument();
      expect(screen.getByText("Ctrl+Alt+T")).toBeInTheDocument();
      expect(screen.getByText("Clear Tags")).toBeInTheDocument();
      expect(screen.getByText("Ctrl+E")).toBeInTheDocument();
      expect(screen.getByText("Export")).toBeInTheDocument();
    });

    it("renders empty when no shortcuts provided", () => {
      const { container } = render(<KbdShortcutBar />);
      expect(container.firstChild).toBeEmptyDOMElement();
    });
  });
});
