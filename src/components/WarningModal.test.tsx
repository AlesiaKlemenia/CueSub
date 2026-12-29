import { fireEvent, render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { WarningModal } from "./WarningModal";

jest.mock("lucide-react", () => ({
  X: () => <span data-testid="x-icon" />,
}));

describe("WarningModal", () => {
  const onClose = jest.fn();
  const onConfirm = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("does not render when isOpen is false", () => {
    render(
      <WarningModal
        isOpen={false}
        onClose={onClose}
        message="Test warning message"
        t={translations.en}
      />
    );
    expect(screen.queryByText("Test warning message")).not.toBeInTheDocument();
  });

  test("renders custom title, message and closeLabel when open", () => {
    render(
      <WarningModal
        isOpen={true}
        onClose={onClose}
        title="Custom Warning Title"
        message="Non-standard structure detected"
        closeLabel="I understand"
        t={translations.en}
      />
    );

    expect(screen.getByText("Custom Warning Title")).toBeInTheDocument();
    expect(screen.getByText("Non-standard structure detected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "I understand" })).toBeInTheDocument();
  });

  test("calls onClose when close button is clicked", () => {
    render(
      <WarningModal
        isOpen={true}
        onClose={onClose}
        message="Warning text"
        closeLabel="Dismiss"
        t={translations.en}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("renders onConfirm button if provided and calls onConfirm on click", () => {
    render(
      <WarningModal
        isOpen={true}
        onClose={onClose}
        onConfirm={onConfirm}
        message="Proceed with warning?"
        confirmText="Proceed"
        closeLabel="Cancel"
        t={translations.en}
      />
    );

    expect(screen.getByRole("button", { name: "Proceed" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Proceed" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test("falls back to localized texts from t", () => {
    render(
      <WarningModal
        isOpen={true}
        onClose={onClose}
        onConfirm={onConfirm}
        message="Text"
        t={translations.ru}
      />
    );

    expect(screen.getByRole("heading", { name: translations.ru.warningTitle })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: translations.ru.cancelExport })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: translations.ru.confirmExport })).toBeInTheDocument();
  });
});
