import { type FC, useId } from "react";

import { ToggleSwitch } from "@/components/ui/ToggleSwitch";

interface RuleToggleItemProps {
  title: string;
  description: string;
  badgeText: string;
  badgeType?: "builtin" | "optional";
  checked: boolean;
  disabled?: boolean;
  disabledTitle?: string;
  onChange?: () => void;
}

export const RuleToggleItem: FC<RuleToggleItemProps> = ({
  title,
  description,
  badgeText,
  badgeType = "optional",
  checked,
  disabled = false,
  disabledTitle,
  onChange,
}) => {
  const isBuiltin = badgeType === "builtin";
  const switchId = useId();

  return (
    <div
      className={`flex items-start justify-between p-3.5 bg-surface-container border border-outline-variant rounded transition-colors ${
        disabled ? "border-outline-variant/50 opacity-80" : "hover:border-outline-variant/80"
      }`}
    >
      <label
        htmlFor={switchId}
        className={`space-y-0.5 max-w-[80%] ${disabled ? "" : "cursor-pointer"}`}
      >
        <div className="flex items-center gap-2">
          <span className="font-body-md text-body-md text-on-surface font-semibold">{title}</span>
          <span
            className={`text-[10px] font-label-caps px-1 py-0.5 rounded font-bold uppercase ${
              isBuiltin
                ? "bg-error-container/20 border border-error/20 text-error"
                : "bg-on-tertiary-fixed-variant/10 border border-tertiary/20 text-tertiary"
            }`}
          >
            {badgeText}
          </span>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant opacity-75">
          {description}
        </p>
      </label>

      <div className="mt-1">
        <ToggleSwitch
          id={switchId}
          checked={checked}
          disabled={disabled}
          disabledTitle={disabledTitle}
          ariaLabel={title}
          onChange={() => {
            onChange?.();
          }}
        />
      </div>
    </div>
  );
};
