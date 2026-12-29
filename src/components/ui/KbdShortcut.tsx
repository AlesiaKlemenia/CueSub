import { type FC } from "react";

export interface KbdShortcutProps {
  shortcut: string;
  label: string;
  className?: string | undefined;
  labelClassName?: string | undefined;
}

export const KbdShortcut: FC<KbdShortcutProps> = ({
  shortcut,
  label,
  className = "",
  labelClassName = "",
}) => {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <kbd className="bg-surface-container-highest text-on-surface px-1.5 py-0.5 rounded shadow-sm font-mono-sm text-[11px]">
        {shortcut}
      </kbd>
      <span className={labelClassName || "text-on-surface-variant"}>{label}</span>
    </span>
  );
};
