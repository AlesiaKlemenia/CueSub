import { detectSystemLanguage, Language, translations, TranslationSchema } from "@utils/i18n";
import { Dispatch, SetStateAction, useCallback, useEffect, useState } from "react";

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
  const [lang, setLang] = useState<Language>(() => detectSystemLanguage());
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

  const t = translations[lang];

  const handleToggleLang = useCallback(() => {
    setLang((prevLang) => (prevLang === "ru" ? "en" : "ru"));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("cuesub_lang", lang);
    } catch (e) {
      console.error(e);
    }
    window.document.documentElement.lang = lang;
  }, [lang]);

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
