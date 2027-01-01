import { type TranslationSchema } from "@utils/i18n";
import { Search, X } from "lucide-react";
import { type FC, type RefObject } from "react";

interface SubtitleTableSearchProps {
  value: string;
  onChange: (value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  t: TranslationSchema;
}

export const SubtitleTableSearch: FC<SubtitleTableSearchProps> = ({
  value,
  onChange,
  inputRef,
  t,
}) => {
  const handleClear = (): void => {
    onChange("");
    inputRef.current?.focus();
  };

  return (
    <div className="p-3 border-b border-outline-variant/30 bg-surface-container-lowest flex items-center justify-between gap-4">
      <div className="relative flex-1 max-w-md">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant opacity-50 pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.search}
          className="w-full bg-surface-container-high border border-outline-variant/40 rounded-lg pl-9 pr-9 py-1.5 text-body-md font-body-md text-on-surface caret-primary placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary transition-colors"
        />
        {value.length > 0 && (
          <button
            type="button"
            aria-label={t.clearSearch}
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
};
