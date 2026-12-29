import { createContext, useContext } from "react";

import { type SubtitleDataContextType } from "./SubtitleContext.types";

export const SubtitleDataContext = createContext<SubtitleDataContextType | undefined>(undefined);

export const useSubtitleData = (): SubtitleDataContextType => {
  const context = useContext(SubtitleDataContext);
  if (!context) {
    throw new Error("useSubtitleData must be used within a SubtitleProvider");
  }
  return context;
};
