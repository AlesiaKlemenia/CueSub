import { I18nProvider } from "@i18n/I18nProvider";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactElement, type ReactNode, StrictMode } from "react";

import { useAppLayoutState } from "./useAppLayoutState";

const I18nWrapper = ({ children }: { children: ReactNode }): ReactElement =>
  createElement(I18nProvider, null, children);

const StrictModeWrapper = ({ children }: { children: ReactNode }): ReactElement =>
  createElement(I18nProvider, null, createElement(StrictMode, null, children));

describe("useAppLayoutState", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
    document.documentElement.lang = "";
    document.documentElement.classList.remove("dark");
  });

  test("should initialize lang from localStorage if present", () => {
    localStorage.setItem("cuesub_lang", "ru");
    const { result } = renderHook(() => useAppLayoutState(), { wrapper: I18nWrapper });
    expect(result.current.lang).toBe("ru");
  });

  test("should toggle lang and persist to localStorage", () => {
    localStorage.setItem("cuesub_lang", "en");
    const { result } = renderHook(() => useAppLayoutState(), { wrapper: I18nWrapper });
    expect(result.current.lang).toBe("en");

    act(() => {
      result.current.handleToggleLang();
    });

    expect(result.current.lang).toBe("ru");
    expect(localStorage.getItem("cuesub_lang")).toBe("ru");
  });

  test("does not cause duplicate localStorage writes inside updaters in StrictMode", () => {
    const setItemSpy = jest.spyOn(Storage.prototype, "setItem");
    const { result } = renderHook(() => useAppLayoutState(), {
      wrapper: StrictModeWrapper,
    });

    setItemSpy.mockClear();

    act(() => {
      result.current.handleToggleLang();
    });

    expect(setItemSpy).toHaveBeenCalledTimes(1);
    expect(setItemSpy).toHaveBeenLastCalledWith("cuesub_lang", result.current.lang);

    setItemSpy.mockClear();

    act(() => {
      result.current.handleToggleTheme();
    });

    expect(setItemSpy).toHaveBeenCalledTimes(1);
    expect(setItemSpy).toHaveBeenLastCalledWith(
      "cuesub_dark_mode",
      String(result.current.darkMode)
    );
  });

  test("synchronizes documentElement lang and dark class with state", () => {
    localStorage.setItem("cuesub_lang", "ru");
    localStorage.setItem("cuesub_dark_mode", "false");
    const { result } = renderHook(() => useAppLayoutState(), { wrapper: I18nWrapper });

    expect(result.current.lang).toBe("ru");
    expect(result.current.darkMode).toBe(false);
    expect(document.documentElement.lang).toBe("ru");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    act(() => {
      result.current.handleToggleLang();
      result.current.handleToggleTheme();
    });

    expect(result.current.lang).toBe("en");
    expect(result.current.darkMode).toBe(true);
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
