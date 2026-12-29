import { MainAppContent } from "@components/layout/MainAppContent";
import { SubtitleProvider } from "@features/subtitles/context";
import { I18nProvider } from "@i18n/I18nProvider";
import { type JSX } from "react";

const App = (): JSX.Element => {
  return (
    <I18nProvider>
      <SubtitleProvider>
        <MainAppContent />
      </SubtitleProvider>
    </I18nProvider>
  );
};

export default App;
