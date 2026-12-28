import { useSubtitles } from "@features/subtitles/context/SubtitleContext";
import { SubtitleProvider } from "@features/subtitles/context/SubtitleProvider";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { useI18n } from "./I18nContext";
import { I18nProvider } from "./I18nProvider";

const LanguageConsumer = (): React.JSX.Element => {
  const { lang, t, setLang, toggleLang } = useI18n();

  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="copy">{t.langSwitch}</span>
      <button type="button" onClick={toggleLang}>
        toggle
      </button>
      <button type="button" onClick={() => setLang("ru")}>
        set-ru
      </button>
    </div>
  );
};

const UploadHarness = (): React.JSX.Element => {
  const { t, toggleLang } = useI18n();
  const { fileErrorMsg, handleUploadFiles } = useSubtitles();

  return (
    <div>
      <button type="button" onClick={toggleLang}>
        toggle-lang
      </button>
      <input
        type="file"
        aria-label="upload"
        onChange={(e) => {
          if (e.target.files) {
            handleUploadFiles(e.target.files);
          }
        }}
      />
      <div data-testid="error">{fileErrorMsg}</div>
      <div data-testid="lang-copy">{t.langSwitch}</div>
    </div>
  );
};

describe("I18nProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "";
  });

  test("initializes language, persists it and syncs documentElement.lang", () => {
    localStorage.setItem("cuesub_lang", "ru");

    render(
      <I18nProvider>
        <LanguageConsumer />
      </I18nProvider>
    );

    expect(screen.getByTestId("lang")).toHaveTextContent("ru");
    expect(screen.getByTestId("copy")).toHaveTextContent(translations.ru.langSwitch);
    expect(document.documentElement.lang).toBe("ru");
    expect(localStorage.getItem("cuesub_lang")).toBe("ru");

    fireEvent.click(screen.getByRole("button", { name: "toggle" }));

    expect(screen.getByTestId("lang")).toHaveTextContent("en");
    expect(screen.getByTestId("copy")).toHaveTextContent(translations.en.langSwitch);
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("cuesub_lang")).toBe("en");

    act(() => {
      screen.getByRole("button", { name: "set-ru" }).click();
    });

    expect(screen.getByTestId("lang")).toHaveTextContent("ru");
    expect(document.documentElement.lang).toBe("ru");
    expect(localStorage.getItem("cuesub_lang")).toBe("ru");
  });

  test("upload error is produced in the newly selected language after toggleLang", () => {
    localStorage.setItem("cuesub_lang", "ru");

    render(
      <I18nProvider>
        <SubtitleProvider>
          <UploadHarness />
        </SubtitleProvider>
      </I18nProvider>
    );

    expect(screen.getByTestId("lang-copy")).toHaveTextContent(translations.ru.langSwitch);

    fireEvent.click(screen.getByRole("button", { name: "toggle-lang" }));

    expect(screen.getByTestId("lang-copy")).toHaveTextContent(translations.en.langSwitch);

    const unsupportedFile = new File(["some text"], "subs.txt", { type: "text/plain" });
    fireEvent.change(screen.getByLabelText("upload"), {
      target: { files: [unsupportedFile] },
    });

    expect(screen.getByTestId("error")).toHaveTextContent(
      translations.en.errorUnsupportedFormat.replace("{ext}", ".txt")
    );
  });
});
