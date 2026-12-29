import { createContext, useContext } from "react";

import { type SubtitleSelectionContextType } from "./SubtitleContext.types";

export const SubtitleSelectionContext = createContext<SubtitleSelectionContextType | undefined>(
  undefined
);

export const useSubtitleSelection = (): SubtitleSelectionContextType => {
  const context = useContext(SubtitleSelectionContext);
  if (!context) {
    throw new Error("useSubtitleSelection must be used within a SubtitleProvider");
  }
  return context;
};
