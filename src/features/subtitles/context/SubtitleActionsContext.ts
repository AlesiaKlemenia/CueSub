import { createContext, useContext } from "react";

import { type SubtitleActionsContextType } from "./SubtitleContext.types";

export const SubtitleActionsContext = createContext<SubtitleActionsContextType | undefined>(
  undefined
);

export const useSubtitleActions = (): SubtitleActionsContextType => {
  const context = useContext(SubtitleActionsContext);
  if (!context) {
    throw new Error("useSubtitleActions must be used within a SubtitleProvider");
  }
  return context;
};
