import { render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { Footer } from "./Footer";

describe("Footer", () => {
  it("shows undo, redo, select-all and search shortcut hints when files are loaded", () => {
    render(<Footer filesLength={1} t={translations.en} />);

    expect(screen.getByText("Ctrl+Z")).toBeInTheDocument();
    expect(screen.getByText(translations.en.undo)).toBeInTheDocument();
    expect(screen.getByText("Ctrl+Y")).toBeInTheDocument();
    expect(screen.getByText(translations.en.redo)).toBeInTheDocument();
    expect(screen.getByText("Ctrl+A")).toBeInTheDocument();
    expect(screen.getByText(translations.en.selectAll)).toBeInTheDocument();
    expect(screen.getByText("Ctrl+F")).toBeInTheDocument();
    expect(screen.getByText(translations.en.search)).toBeInTheDocument();
  });

  it("hides shortcut hints when there are no files", () => {
    render(<Footer filesLength={0} t={translations.en} />);

    expect(screen.queryByText("Ctrl+A")).not.toBeInTheDocument();
  });
});
