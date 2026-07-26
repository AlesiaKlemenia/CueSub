import { useSubtitlesState } from "@features/subtitles/hooks/useSubtitlesState";
import React from "react";

import { SubtitleContext } from "./SubtitleContext";

export const SubtitleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const value = useSubtitlesState();

  return <SubtitleContext.Provider value={value}>{children}</SubtitleContext.Provider>;
};
