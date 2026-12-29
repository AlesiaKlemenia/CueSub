import { type FC } from "react";

import { KbdShortcut, type KbdShortcutProps } from "./KbdShortcut";

export interface KbdShortcutBarProps {
  shortcuts?: KbdShortcutProps[];
  className?: string;
  itemClassName?: string;
  labelClassName?: string;
}

export const KbdShortcutBar: FC<KbdShortcutBarProps> = ({
  shortcuts = [],
  className = "flex items-center gap-6 font-mono text-[11px]",
  itemClassName,
  labelClassName,
}) => {
  return (
    <div className={className}>
      {shortcuts.map((s, index) => (
        <KbdShortcut
          key={`${s.shortcut}-${index}`}
          shortcut={s.shortcut}
          label={s.label}
          className={itemClassName || s.className}
          labelClassName={labelClassName || s.labelClassName}
        />
      ))}
    </div>
  );
};
