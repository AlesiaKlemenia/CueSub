import { SubtitleItem } from "@types";
import { translations } from "@utils/i18n";
import { FC, useMemo } from "react";

interface HeaderStatsProps {
  items: SubtitleItem[];
  activeSort: "confirmed_sign" | "suspected" | null;
  onSortChange: (status: "confirmed_sign" | "suspected") => void;
  t: (typeof translations)["ru"];
}

export const HeaderStats: FC<HeaderStatsProps> = ({ items, activeSort, onSortChange, t }) => {
  const total = items.length;
  const { confirmed, suspected } = useMemo(() => {
    let conf = 0;
    let susp = 0;
    for (let i = 0; i < items.length; i++) {
      const status = items[i].status;
      if (status === "confirmed_sign") {
        conf++;
      } else if (status === "suspected") {
        susp++;
      }
    }
    return { confirmed: conf, suspected: susp };
  }, [items]);

  if (total === 0) return null;

  return (
    <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono-sm pl-2">
      <span className="text-on-surface-variant opacity-60">{t.stats}:</span>
      <span className="bg-surface-container-high px-1.5 py-0.5 rounded text-on-surface">
        {t.total}: {total}
      </span>
      <button
        onClick={() => onSortChange("confirmed_sign")}
        className={`bg-error-container/30 border px-1.5 py-0.5 rounded text-error font-bold transition-all hover:bg-error-container/50 ${
          activeSort === "confirmed_sign" ? "border-error ring-1 ring-error/50" : "border-error/20"
        }`}
        title={t.sortBySigns}
      >
        {t.signs}: {confirmed}
      </button>
      <button
        onClick={() => onSortChange("suspected")}
        className={`bg-on-tertiary-fixed-variant/20 border px-1.5 py-0.5 rounded text-tertiary font-bold transition-all hover:bg-on-tertiary-fixed-variant/40 ${
          activeSort === "suspected"
            ? "border-tertiary ring-1 ring-tertiary/50"
            : "border-tertiary/20"
        }`}
        title={t.sortBySuspected}
      >
        {t.suspected}: {suspected}
      </button>
    </div>
  );
};
