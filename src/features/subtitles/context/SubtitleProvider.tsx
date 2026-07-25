import React from "react";

import { useSubtitlesState } from "../hooks/useSubtitlesState";
import { SubtitleContext } from "./SubtitleContext";

export const SubtitleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const value = useSubtitlesState();

  return <SubtitleContext.Provider value={value}>{children}</SubtitleContext.Provider>;
};
