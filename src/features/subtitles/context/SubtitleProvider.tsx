import { useSubtitlesState } from "@features/subtitles/hooks/useSubtitlesState";
import { FC, ReactNode } from "react";

import { SubtitleContext } from "./SubtitleContext";

export const SubtitleProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const value = useSubtitlesState();

  return <SubtitleContext.Provider value={value}>{children}</SubtitleContext.Provider>;
};
