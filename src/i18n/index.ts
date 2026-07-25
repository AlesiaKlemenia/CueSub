import { en } from "./locales/en";
import { ru, TranslationSchema } from "./locales/ru";

export type Language = "ru" | "en";

export const translations: Record<Language, TranslationSchema> = {
  ru,
  en,
};

export type { TranslationSchema };

export function detectSystemLanguage(): Language {
  try {
    const saved = localStorage.getItem("cuesub_lang");
    if (saved === "ru" || saved === "en") {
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
