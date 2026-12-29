import { useMemo } from "react";

import { useSubtitleActions } from "./SubtitleActionsContext";
import { type SubtitleContextType } from "./SubtitleContext.types";
import { useSubtitleData } from "./SubtitleDataContext";
import { useSubtitleSelection } from "./SubtitleSelectionContext";

/**
 * Legacy facade kept for compatibility: combines the three split contexts
 * into the original monolithic shape. Prefer the slice hooks for new code.
 */
export const useSubtitles = (): SubtitleContextType => {
  const data = useSubtitleData();
  const selection = useSubtitleSelection();
  const actions = useSubtitleActions();

  return useMemo(
    () => ({
      ...data,
      ...selection,
      ...actions,
    }),
    [data, selection, actions]
  );
};
