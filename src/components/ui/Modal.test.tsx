import { fireEvent, render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { Modal } from "./Modal";

jest.mock("lucide-react", () => ({
  X: () => <span data-testid="x-icon" />,
}));

describe("Modal", () => {
  it("renders with dialog role, aria-modal, and aria-labelledby", () => {
    render(
      <Modal isOpen={true} onClose={jest.fn()} title="Settings Dialog" t={translations.en}>
        <div>Modal Content</div>
      </Modal>
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const titleElement = screen.getByRole("heading", { name: "Settings Dialog" });
    expect(titleElement).toBeInTheDocument();
    expect(dialog).toHaveAttribute("aria-labelledby", titleElement.getAttribute("id"));
  });

  it("does not render when isOpen is false", () => {
    render(
      <Modal isOpen={false} onClose={jest.fn()} title="Closed Dialog" t={translations.en}>
        <div>Modal Content</div>
      </Modal>
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("calls onClose when Escape key is pressed", () => {
    const handleClose = jest.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Dialog" t={translations.en}>
        <div>Modal Content</div>
      </Modal>
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("traps focus inside the modal on Tab and Shift+Tab", () => {
    render(
      <Modal
        isOpen={true}
        onClose={jest.fn()}
        title="Trap Test"
        t={translations.en}
        footer={
          <div>
            <button>Cancel</button>
            <button>Save</button>
          </div>
        }
      >
        <input placeholder="Input 1" />
      </Modal>
    );

    const closeBtn = screen.getByRole("button", { name: "Close" });
    const saveBtn = screen.getByRole("button", { name: "Save" });

    // Focus starts or is directed to close button
    closeBtn.focus();
    expect(document.activeElement).toBe(closeBtn);

    // Mock offsetParent for JSDOM
    Object.defineProperty(closeBtn, "offsetParent", { get: () => document.body });
    Object.defineProperty(saveBtn, "offsetParent", { get: () => document.body });

    // Shift+Tab on first element wraps around to last element
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(saveBtn);

    // Tab on last element wraps around to first element
    fireEvent.keyDown(window, { key: "Tab", shiftKey: false });
    expect(document.activeElement).toBe(closeBtn);
  });

  it("uses closeLabel or t.close as aria-label for the close button", () => {
    const { rerender } = render(
      <Modal
        isOpen={true}
        onClose={jest.fn()}
        title="Test"
        closeLabel="Закрыть окно"
        t={translations.ru}
      >
        <div>Content</div>
      </Modal>
    );

    expect(screen.getByRole("button", { name: "Закрыть окно" })).toBeInTheDocument();

    rerender(
      <Modal isOpen={true} onClose={jest.fn()} title="Test" t={translations.ru}>
        <div>Content</div>
      </Modal>
    );

    expect(screen.getByRole("button", { name: translations.ru.close })).toBeInTheDocument();
  });
});
