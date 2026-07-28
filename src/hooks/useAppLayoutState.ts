import { detectSystemLanguage, Language, translations, TranslationSchema } from "@utils/i18n";
import { Dispatch, SetStateAction, useCallback, useEffect, useState } from "react";

export interface UseAppLayoutStateReturn {
  lang: Language;
  darkMode: boolean;
  sidebarVisible: boolean;
  settingsOpen: boolean;
  supportOpen: boolean;
  t: TranslationSchema;
  setSidebarVisible: Dispatch<SetStateAction<boolean>>;
  setSettingsOpen: Dispatch<SetStateAction<boolean>>;
  setSupportOpen: Dispatch<SetStateAction<boolean>>;
  handleToggleLang: () => void;
  handleToggleTheme: () => void;
}

export function useAppLayoutState(): UseAppLayoutStateReturn {
  const [lang, setLang] = useState<Language>(() => detectSystemLanguage());
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const t = translations[lang];

  const handleToggleLang = useCallback(() => {
    setLang((prevLang) => {
      const nextLang = prevLang === "ru" ? "en" : "ru";
      try {
        localStorage.setItem("cuesub_lang", nextLang);
      } catch (e) {
        console.error(e);
      }
      return nextLang;
    });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  useEffect(() => {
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
    supportOpen,
    t,
    setSidebarVisible,
    setSettingsOpen,
    setSupportOpen,
    handleToggleLang,
    handleToggleTheme,
  };
}
