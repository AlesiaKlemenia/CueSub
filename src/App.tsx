import { MainAppContent } from "@components/layout/MainAppContent";
import { SubtitleProvider } from "@features/subtitles/context";
import { JSX } from "react";

const App = (): JSX.Element => {
  return (
    <SubtitleProvider>
      <MainAppContent />
    </SubtitleProvider>
  );
};

export default App;
