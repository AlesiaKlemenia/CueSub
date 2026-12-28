import { fireEvent, render, screen } from "@testing-library/react";

import { RuleToggleItem } from "./RuleToggleItem";

describe("RuleToggleItem", () => {
  it("renders title, description and badge", () => {
    render(
      <RuleToggleItem
        title="Check CPL"
        description="Limits characters per line"
        badgeText="Builtin"
        badgeType="builtin"
        checked={true}
      />
    );

    expect(screen.getByText("Check CPL")).toBeInTheDocument();
    expect(screen.getByText("Limits characters per line")).toBeInTheDocument();
    expect(screen.getByText("Builtin")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Check CPL" })).toBeChecked();
  });

  it("calls onChange when container or switch is clicked", () => {
    const handleChange = jest.fn();
    render(
      <RuleToggleItem
        title="Check CPS"
        description="Limits characters per second"
        badgeText="Optional"
        checked={false}
        onChange={handleChange}
      />
    );

    const checkbox = screen.getByRole("checkbox", { name: "Check CPS" });
    fireEvent.click(checkbox);
    expect(handleChange).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("Check CPS"));
    expect(handleChange).toHaveBeenCalledTimes(2);
  });

  it("associates the row text with the switch via label htmlFor", () => {
    render(
      <RuleToggleItem
        title="Check CPL"
        description="Limits characters per line"
        badgeText="Optional"
        checked={false}
        onChange={jest.fn()}
      />
    );

    const checkbox = screen.getByRole("checkbox", { name: "Check CPL" });
    const label = document.querySelector(`label[for="${checkbox.id}"]`);
    expect(label).toHaveTextContent("Check CPL");
    expect(label).toHaveTextContent("Limits characters per line");
  });

  it("does not call onChange when disabled", () => {
    const handleChange = jest.fn();
    render(
      <RuleToggleItem
        title="Disabled Rule"
        description="Disabled rule description"
        badgeText="Builtin"
        checked={true}
        disabled={true}
        disabledTitle="This rule is locked"
        onChange={handleChange}
      />
    );

    const checkbox = screen.getByRole("checkbox", { name: "Disabled Rule" });
    expect(checkbox).toBeDisabled();

    fireEvent.click(screen.getByText("Disabled Rule"));
    expect(handleChange).not.toHaveBeenCalled();
  });
});
