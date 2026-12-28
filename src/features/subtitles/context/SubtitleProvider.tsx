import { useSubtitlesState } from "@features/subtitles/hooks/useSubtitlesState";
import { useI18n } from "@i18n/I18nContext";
import { FC, ReactNode } from "react";

import { SubtitleContext } from "./SubtitleContext";

export const SubtitleProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const { t } = useI18n();
  const value = useSubtitlesState(t);

  return <SubtitleContext.Provider value={value}>{children}</SubtitleContext.Provider>;
};
