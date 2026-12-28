import { en } from "./locales/en";
import { ru, type TranslationSchema } from "./locales/ru";

export type Language = "ru" | "en";

export const translations: Record<Language, TranslationSchema> = {
  ru,
  en,
};

export type { TranslationSchema };

export function isLanguage(value: unknown): value is Language {
  return value === "ru" || value === "en";
}

export function detectSystemLanguage(): Language {
  try {
    const saved = localStorage.getItem("cuesub_lang");
    if (isLanguage(saved)) {
      return saved;
    }
    const navLang = (
      navigator.language ||
      (navigator.languages && navigator.languages[0]) ||
      ""
    ).toLowerCase();
    if (navLang.startsWith("ru")) {
      return "ru";
    }
  } catch (error) {
    console.error("Error detecting language:", error);
  }
  return "en";
}
