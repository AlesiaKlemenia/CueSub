import { createContext, useContext } from "react";

import { SubtitleContextType } from "./SubtitleContext.types";

export const SubtitleContext = createContext<SubtitleContextType | undefined>(undefined);

export const useSubtitles = (): SubtitleContextType => {
  const context = useContext(SubtitleContext);
  if (!context) {
    throw new Error("useSubtitles must be used within a SubtitleProvider");
  }
  return context;
};
