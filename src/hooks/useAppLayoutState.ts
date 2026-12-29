import { useI18n } from "@i18n/I18nContext";
import { type Language, type TranslationSchema } from "@utils/i18n";
import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from "react";

export interface UseAppLayoutStateReturn {
  lang: Language;
  darkMode: boolean;
  sidebarVisible: boolean;
  settingsOpen: boolean;
  t: TranslationSchema;
  setSidebarVisible: Dispatch<SetStateAction<boolean>>;
  setSettingsOpen: Dispatch<SetStateAction<boolean>>;
  handleToggleLang: () => void;
  handleToggleTheme: () => void;
}

export function useAppLayoutState(): UseAppLayoutStateReturn {
  const { lang, t, toggleLang: handleToggleLang } = useI18n();
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem("cuesub_dark_mode");
      if (saved === "false") return false;
    } catch (e) {
      console.error(e);
    }
    return true;
  });
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleToggleTheme = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("cuesub_dark_mode", String(darkMode));
    } catch (e) {
      console.error(e);
    }
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  return {
    lang,
    darkMode,
    sidebarVisible,
    settingsOpen,
    t,
    setSidebarVisible,
    setSettingsOpen,
    handleToggleLang,
    handleToggleTheme,
  };
}
