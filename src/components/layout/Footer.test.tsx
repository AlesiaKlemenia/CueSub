import { render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { Footer } from "./Footer";

describe("Footer", () => {
  it("shows the select-all shortcut hint when files are loaded", () => {
    render(<Footer filesLength={1} t={translations.en} />);

    expect(screen.getByText("Ctrl+A")).toBeInTheDocument();
    expect(screen.getByText(translations.en.selectAll)).toBeInTheDocument();
  });

  it("hides shortcut hints when there are no files", () => {
    render(<Footer filesLength={0} t={translations.en} />);

    expect(screen.queryByText("Ctrl+A")).not.toBeInTheDocument();
  });
});
