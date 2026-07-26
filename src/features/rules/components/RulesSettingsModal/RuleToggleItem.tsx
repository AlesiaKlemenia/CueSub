import React from "react";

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

export const RuleToggleItem: React.FC<RuleToggleItemProps> = ({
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

  return (
    <div
      className={`flex items-start justify-between p-3.5 bg-surface-container border border-outline-variant rounded transition-colors ${
        disabled
          ? "border-outline-variant/50 opacity-80"
          : "hover:border-outline-variant/80 cursor-pointer"
      }`}
    >
      <div className="space-y-0.5 max-w-[80%]">
        <div className="flex items-center gap-2">
          <span className="font-body-md text-body-md text-on-surface font-semibold">{title}</span>
          <span
            className={`text-[10px] font-label-caps px-1 py-0.2 rounded font-bold uppercase ${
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
      </div>

      <label
        className={`relative inline-flex items-center mt-1 ${
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
        }`}
        title={disabledTitle}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          readOnly={disabled}
          onChange={disabled ? undefined : onChange}
          className="sr-only peer"
        />
        <div className="w-9 h-5 bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
      </label>
    </div>
  );
};
