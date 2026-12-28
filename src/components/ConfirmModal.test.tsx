import { fireEvent, render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { ConfirmModal } from "./ConfirmModal";

jest.mock("lucide-react", () => ({
  X: () => <span data-testid="x-icon" />,
}));

describe("ConfirmModal", () => {
  const onClose = jest.fn();
  const onConfirm = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("does not render when isOpen is false", () => {
    render(
      <ConfirmModal
        isOpen={false}
        onClose={onClose}
        onConfirm={onConfirm}
        message="Are you sure?"
        t={translations.en}
      />
    );
    expect(screen.queryByText("Are you sure?")).not.toBeInTheDocument();
  });

  test("renders title, message, and buttons when isOpen is true", () => {
    render(
      <ConfirmModal
        isOpen={true}
        onClose={onClose}
        onConfirm={onConfirm}
        title="Confirmation Title"
        message="Are you sure you want to proceed?"
        confirmText="Yes, Proceed"
        cancelText="No, Go Back"
        t={translations.en}
      />
    );

    expect(screen.getByText("Confirmation Title")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to proceed?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "No, Go Back" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes, Proceed" })).toBeInTheDocument();
  });

  test("calls onClose when cancel button is clicked", () => {
    render(
      <ConfirmModal
        isOpen={true}
        onClose={onClose}
        onConfirm={onConfirm}
        message="Proceed?"
        cancelText="Cancel"
        t={translations.en}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("calls onConfirm and onClose when confirm button is clicked", () => {
    render(
      <ConfirmModal
        isOpen={true}
        onClose={onClose}
        onConfirm={onConfirm}
        message="Proceed?"
        confirmText="Confirm"
        t={translations.en}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("uses localized default button labels from t", () => {
    render(
      <ConfirmModal
        isOpen={true}
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete?"
        message="Proceed?"
        t={translations.ru}
      />
    );

    expect(screen.getByRole("button", { name: translations.ru.ok })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: translations.ru.cancel })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: translations.ru.close })).toBeInTheDocument();
  });
});
