import { act, renderHook } from "@testing-library/react";

import { useAppLayoutState } from "./useAppLayoutState";

describe("useAppLayoutState", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("should initialize lang from localStorage if present", () => {
    localStorage.setItem("cuesub_lang", "ru");
    const { result } = renderHook(() => useAppLayoutState());
    expect(result.current.lang).toBe("ru");
  });

  test("should toggle lang and persist to localStorage", () => {
    localStorage.setItem("cuesub_lang", "en");
    const { result } = renderHook(() => useAppLayoutState());
    expect(result.current.lang).toBe("en");

    act(() => {
      result.current.handleToggleLang();
    });

    expect(result.current.lang).toBe("ru");
    expect(localStorage.getItem("cuesub_lang")).toBe("ru");
  });
});
