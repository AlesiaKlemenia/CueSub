import React from "react";

import { MainAppContent } from "./components/layout/MainAppContent";
import { SubtitleProvider } from "./features/subtitles/context/SubtitleContext";

const App = (): React.JSX.Element => {
  return (
    <SubtitleProvider>
      <MainAppContent />
    </SubtitleProvider>
  );
};

export default App;
