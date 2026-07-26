import { MainAppContent } from "@components/layout/MainAppContent";
import { SubtitleProvider } from "@features/subtitles/context";
import React from "react";

const App = (): React.JSX.Element => {
  return (
    <SubtitleProvider>
      <MainAppContent />
    </SubtitleProvider>
  );
};

export default App;
