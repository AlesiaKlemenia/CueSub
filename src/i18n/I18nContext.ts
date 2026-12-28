import { createContext, useContext } from "react";

import { type Language, type TranslationSchema } from "./index";

export interface I18nContextValue {
  lang: Language;
  t: TranslationSchema;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
}

export const I18nContext = createContext<I18nContextValue | null>(null);

export const useI18n = (): I18nContextValue => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
};
