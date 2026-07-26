import { ErrorBoundary } from "@components/ErrorBoundary";
import { render, screen } from "@testing-library/react";
import React from "react";

const CrashingComponent = (): React.JSX.Element => {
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
    expect(screen.queryByText("Fallback UI")).not.toBeInTheDocument();
  });

  test("renders fallback UI when a child crashes", () => {
    render(
      <ErrorBoundary fallback={<div>Fallback UI</div>}>
        <CrashingComponent />
      </ErrorBoundary>
    );

    expect(screen.getByText("Fallback UI")).toBeInTheDocument();
  });

  test("renders function fallback UI with error details", () => {
    render(
      <ErrorBoundary
        fallback={(error, reset) => (
          <div>
            <span>Error: {error.message}</span>
            <button onClick={reset}>Reset</button>
          </div>
        )}
      >
        <CrashingComponent />
      </ErrorBoundary>
    );

    expect(screen.getByText("Error: Test render crash")).toBeInTheDocument();
    expect(screen.getByText("Reset")).toBeInTheDocument();
  });
});
