import { fireEvent, render, screen } from "@testing-library/react";

import { ToggleSwitch } from "./ToggleSwitch";

describe("ToggleSwitch", () => {
  it("renders correctly with unchecked state", () => {
    render(<ToggleSwitch checked={false} ariaLabel="Test Toggle" />);
    const checkbox = screen.getByRole("checkbox", { name: "Test Toggle" });
    expect(checkbox).not.toBeChecked();
    expect(checkbox).not.toBeDisabled();
  });

  it("renders correctly with checked state", () => {
    render(<ToggleSwitch checked={true} ariaLabel="Test Toggle" />);
    const checkbox = screen.getByRole("checkbox", { name: "Test Toggle" });
    expect(checkbox).toBeChecked();
  });

  it("calls onChange when clicked", () => {
    const handleChange = jest.fn();
    render(<ToggleSwitch checked={false} onChange={handleChange} ariaLabel="Test Toggle" />);
    const checkbox = screen.getByRole("checkbox", { name: "Test Toggle" });

    fireEvent.click(checkbox);
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it("renders label when provided and is accessible", () => {
    const handleChange = jest.fn();
    render(<ToggleSwitch checked={false} onChange={handleChange} label="Enable notifications" />);

    expect(screen.getByText("Enable notifications")).toBeInTheDocument();
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it("handles disabled state properly", () => {
    const handleChange = jest.fn();
    render(
      <ToggleSwitch
        checked={true}
        disabled={true}
        disabledTitle="Feature locked"
        onChange={handleChange}
        ariaLabel="Disabled toggle"
      />
    );
    const checkbox = screen.getByRole("checkbox", { name: "Disabled toggle" });
    expect(checkbox).toBeDisabled();

    fireEvent.click(checkbox);
    expect(handleChange).not.toHaveBeenCalled();
  });
});
