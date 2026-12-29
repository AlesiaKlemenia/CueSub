import { fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleItem, type ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";

import { TableActionsCell } from "./TableActionsCell";

jest.mock("lucide-react", () => ({
  CheckCircle: () => <span data-testid="check-circle" />,
  EyeOff: () => <span data-testid="eye-off" />,
  AlertTriangle: () => <span data-testid="alert-triangle" />,
  XCircle: () => <span data-testid="x-circle" />,
}));

describe("TableActionsCell", () => {
  const defaultConfig: ValidationRulesConfig = {
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: true,
  };

  const ru = translations.ru;

  const suspectedItem: SubtitleItem = {
    id: "item-1",
    index: 1,
    startTime: "00:00:01.000",
    endTime: "00:00:03.000",
    style: "Default",
    actor: "",
    effect: "",
    content: "SUSPECTED TEXT",
    status: "suspected",
    manualDecision: "none",
  };

  const confirmedItem: SubtitleItem = {
    ...suspectedItem,
    id: "item-2",
    status: "confirmed_sign",
    manualDecision: "none",
  };

  const normalItem: SubtitleItem = {
    ...suspectedItem,
    id: "item-3",
    status: "normal",
    manualDecision: "none",
  };

  const ignoredItem: SubtitleItem = {
    ...suspectedItem,
    id: "item-4",
    status: "ignored",
    manualDecision: "ignored",
  };

  test("renders confirm and ignore buttons for suspected item", () => {
    const onConfirmRow = jest.fn();
    const onIgnoreRow = jest.fn();

    render(
      <TableActionsCell
        item={suspectedItem}
        validationConfig={defaultConfig}
        onConfirmRow={onConfirmRow}
        onIgnoreRow={onIgnoreRow}
        t={ru}
      />
    );

    const confirmBtn = screen.getByTitle(ru.confirmSignTooltip);
    const ignoreBtn = screen.getByTitle(ru.ignoreWarningTooltip);

    expect(confirmBtn).toBeInTheDocument();
    expect(ignoreBtn).toBeInTheDocument();
  });

  test("calls onConfirmRow and stops propagation on mouse down and click", () => {
    const onConfirmRow = jest.fn();
    const onIgnoreRow = jest.fn();

    render(
      <TableActionsCell
        item={suspectedItem}
        validationConfig={defaultConfig}
        onConfirmRow={onConfirmRow}
        onIgnoreRow={onIgnoreRow}
        t={ru}
      />
    );

    const confirmBtn = screen.getByTitle(ru.confirmSignTooltip);
    const mouseDownEvent = fireEvent.mouseDown(confirmBtn);
    expect(mouseDownEvent).toBe(true);

    fireEvent.click(confirmBtn);
    expect(onConfirmRow).toHaveBeenCalledWith("item-1");
  });

  test("calls onIgnoreRow on ignore button click", () => {
    const onConfirmRow = jest.fn();
    const onIgnoreRow = jest.fn();

    render(
      <TableActionsCell
        item={suspectedItem}
        validationConfig={defaultConfig}
        onConfirmRow={onConfirmRow}
        onIgnoreRow={onIgnoreRow}
        t={ru}
      />
    );

    const ignoreBtn = screen.getByTitle(ru.ignoreWarningTooltip);
    fireEvent.mouseDown(ignoreBtn);
    fireEvent.click(ignoreBtn);

    expect(onIgnoreRow).toHaveBeenCalledWith("item-1");
  });

  test("renders unmark button for confirmed_sign item", () => {
    const onConfirmRow = jest.fn();
    const onIgnoreRow = jest.fn();

    render(
      <TableActionsCell
        item={confirmedItem}
        validationConfig={defaultConfig}
        onConfirmRow={onConfirmRow}
        onIgnoreRow={onIgnoreRow}
        t={ru}
      />
    );

    const unmarkBtn = screen.getByTitle(ru.unmarkSignTooltip);
    expect(unmarkBtn).toBeInTheDocument();

    fireEvent.mouseDown(unmarkBtn);
    fireEvent.click(unmarkBtn);

    expect(onConfirmRow).toHaveBeenCalledWith("item-2");
  });

  test("exposes validation reasons on a keyboard-focusable element", () => {
    render(
      <TableActionsCell
        item={suspectedItem}
        validationConfig={defaultConfig}
        onConfirmRow={jest.fn()}
        onIgnoreRow={jest.fn()}
        t={ru}
      />
    );

    const reasonIcon = screen.getByRole("img", { name: ru.reasonUppercase });
    expect(reasonIcon).toHaveAttribute("tabindex", "0");
    expect(reasonIcon).toHaveAttribute("title", ru.reasonUppercase);
  });

  test("renders nothing for normal item", () => {
    const { container } = render(
      <TableActionsCell
        item={normalItem}
        validationConfig={defaultConfig}
        onConfirmRow={jest.fn()}
        onIgnoreRow={jest.fn()}
        t={ru}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  test("renders nothing for ignored item", () => {
    const { container } = render(
      <TableActionsCell
        item={ignoredItem}
        validationConfig={defaultConfig}
        onConfirmRow={jest.fn()}
        onIgnoreRow={jest.fn()}
        t={ru}
      />
    );

    expect(container.firstChild).toBeNull();
  });
});
