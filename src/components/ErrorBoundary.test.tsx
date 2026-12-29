import { ErrorBoundary } from "@components/ErrorBoundary";
import { render, screen } from "@testing-library/react";
import { type JSX } from "react";

const CrashingComponent = (): JSX.Element => {
  throw new Error("Test render crash");
};

describe("ErrorBoundary", () => {
  // Suppress console.error logging in tests for expected errors
  let consoleErrorSpy: jest.SpyInstance;

  beforeAll(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterAll(() => {
    consoleErrorSpy.mockRestore();
  });

  test("renders children normally when there is no error", () => {
    render(
      <ErrorBoundary fallback={<div>Fallback UI</div>}>
        <div data-testid="child">Safe Child</div>
      </ErrorBoundary>
    );
    expect(screen.getByTestId("child")).toBeInTheDocument();
  });

  test("renders fallback UI when child component throws error", () => {
    render(
      <ErrorBoundary fallback={<div data-testid="fallback">Custom Fallback</div>}>
        <CrashingComponent />
      </ErrorBoundary>
    );

    expect(screen.getByTestId("fallback")).toBeInTheDocument();
    expect(screen.getByText("Custom Fallback")).toBeInTheDocument();
  });

  test("calls console.error when catching an error", () => {
    render(
      <ErrorBoundary fallback={<div>Error</div>}>
        <CrashingComponent />
      </ErrorBoundary>
    );

    expect(consoleErrorSpy).toHaveBeenCalled();
  });
});
