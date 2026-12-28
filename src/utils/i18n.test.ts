import { detectSystemLanguage, isLanguage, translations } from "./i18n";

describe("i18n Module", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("translations object contains matching keys for ru and en", () => {
    const ruKeys = Object.keys(translations.ru).sort();
    const enKeys = Object.keys(translations.en).sort();
    expect(ruKeys).toEqual(enKeys);
  });

  test("isLanguage narrows supported language codes", () => {
    expect(isLanguage("ru")).toBe(true);
    expect(isLanguage("en")).toBe(true);
    expect(isLanguage("de")).toBe(false);
    expect(isLanguage("")).toBe(false);
    expect(isLanguage(null)).toBe(false);
  });

  test("detectSystemLanguage returns stored preference if set", () => {
    localStorage.setItem("cuesub_lang", "ru");
    expect(detectSystemLanguage()).toBe("ru");

    localStorage.setItem("cuesub_lang", "en");
    expect(detectSystemLanguage()).toBe("en");
  });

  test("detectSystemLanguage defaults based on navigator.language when not stored", () => {
    localStorage.removeItem("cuesub_lang");

    Object.defineProperty(navigator, "language", {
      value: "ru-RU",
      configurable: true,
    });
    expect(detectSystemLanguage()).toBe("ru");

    Object.defineProperty(navigator, "language", {
      value: "en-US",
      configurable: true,
    });
    expect(detectSystemLanguage()).toBe("en");
  });
});
