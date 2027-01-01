import { fireEvent, render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { ExportAllModal } from "./ExportAllModal";

jest.mock("lucide-react", () => ({
  FileCode: () => <span data-testid="file-code-icon" />,
  FileSpreadsheet: () => <span data-testid="file-spreadsheet-icon" />,
  Layers: () => <span data-testid="layers-icon" />,
  X: () => <span data-testid="x-icon" />,
}));

describe("ExportAllModal", () => {
  const t = translations.en;

  const renderModal = (
    overrides: Partial<React.ComponentProps<typeof ExportAllModal>> = {}
  ): { onClose: jest.Mock; onSelect: jest.Mock } => {
    const onClose = jest.fn();
    const onSelect = jest.fn();
    render(
      <ExportAllModal isOpen={true} onClose={onClose} onSelect={onSelect} t={t} {...overrides} />
    );
    return { onClose, onSelect };
  };

  it("does not render when closed", () => {
    render(<ExportAllModal isOpen={false} onClose={jest.fn()} onSelect={jest.fn()} t={t} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders a dialog with the three composition options and combined selected by default", () => {
    renderModal();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: t.exportCompositionTitle })).toBeInTheDocument();

    expect(screen.getByRole("radio", { name: t.exportOnlyVtt })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: t.exportOnlyCaptions })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: t.exportCombined })).toBeChecked();
  });

  it.each([
    ["vtt", "exportOnlyVtt"],
    ["captions", "exportOnlyCaptions"],
    ["combined", "exportCombined"],
  ] as const)("exports the selected %s composition", (composition, labelKey) => {
    const { onSelect, onClose } = renderModal();

    fireEvent.click(screen.getByRole("radio", { name: t[labelKey] }));
    expect(screen.getByRole("radio", { name: t[labelKey] })).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: t.export }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(composition);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("cancels through the Cancel button and Escape key", () => {
    const { onClose, onSelect } = renderModal();

    fireEvent.click(screen.getByRole("button", { name: t.cancel }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("traps keyboard focus inside the dialog", () => {
    renderModal();

    const closeBtn = screen.getByRole("button", { name: t.close });
    const exportBtn = screen.getByRole("button", { name: t.export });
    closeBtn.focus();
    expect(document.activeElement).toBe(closeBtn);

    Object.defineProperty(closeBtn, "offsetParent", { get: () => document.body });
    Object.defineProperty(exportBtn, "offsetParent", { get: () => document.body });
    screen.getAllByRole("radio").forEach((radio) => {
      Object.defineProperty(radio, "offsetParent", { get: () => document.body });
    });

    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(exportBtn);

    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);
  });
});
