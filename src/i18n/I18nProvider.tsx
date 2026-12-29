import { type FC, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";

import type { I18nContextValue } from "./I18nContext";
import { I18nContext } from "./I18nContext";
import { detectSystemLanguage, type Language, translations } from "./index";

export interface I18nProviderProps {
  children: ReactNode;
}

export const I18nProvider: FC<I18nProviderProps> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => detectSystemLanguage());

  const setLang = useCallback((nextLang: Language): void => {
    setLangState(nextLang);
  }, []);

  const toggleLang = useCallback((): void => {
    setLangState((prevLang) => (prevLang === "ru" ? "en" : "ru"));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("cuesub_lang", lang);
    } catch (error) {
      console.error("Error persisting language:", error);
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      t: translations[lang],
      setLang,
      toggleLang,
    }),
    [lang, setLang, toggleLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};
