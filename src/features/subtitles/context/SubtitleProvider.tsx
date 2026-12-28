import { useSubtitleStateSlices } from "@features/subtitles/hooks/useSubtitlesState";
import { useI18n } from "@i18n/I18nContext";
import { type FC, type ReactNode } from "react";

import { SubtitleActionsContext } from "./SubtitleActionsContext";
import { SubtitleDataContext } from "./SubtitleDataContext";
import { SubtitleSelectionContext } from "./SubtitleSelectionContext";

export const SubtitleProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const { t } = useI18n();
  const { data, selection, actions } = useSubtitleStateSlices(t);

  return (
    <SubtitleDataContext.Provider value={data}>
      <SubtitleSelectionContext.Provider value={selection}>
        <SubtitleActionsContext.Provider value={actions}>
          {children}
        </SubtitleActionsContext.Provider>
      </SubtitleSelectionContext.Provider>
    </SubtitleDataContext.Provider>
  );
};
