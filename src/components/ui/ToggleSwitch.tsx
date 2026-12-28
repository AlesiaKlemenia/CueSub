import { type FC, type InputHTMLAttributes } from "react";

export interface ToggleSwitchProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "type" | "size"
> {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  disabledTitle?: string | undefined;
  label?: string;
  ariaLabel?: string;
  size?: "sm" | "md";
}

export const ToggleSwitch: FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  disabledTitle,
  label,
  ariaLabel,
  size = "md",
  className = "",
  id,
  ...rest
}) => {
  const isSm = size === "sm";

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    if (disabled) return;
    onChange?.(e.target.checked);
  };

  const switchElement = (
    <label
      className={`relative inline-flex items-center ${
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
      } ${className}`}
      title={disabledTitle}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        readOnly={disabled}
        aria-label={ariaLabel || label}
        onChange={disabled ? undefined : handleChange}
        className="sr-only peer"
        {...rest}
      />
      <div
        className={`${
          isSm ? "w-7 h-4" : "w-9 h-5"
        } bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute ${
          isSm
            ? "after:top-[1px] after:left-[1px] after:h-3.5 after:w-3.5"
            : "after:top-[2px] after:left-[2px] after:h-4 after:w-4"
        } after:bg-white after:border-gray-300 after:border after:rounded-full after:transition-all peer-checked:bg-primary`}
      />
    </label>
  );

  if (!label) {
    return switchElement;
  }

  return (
    <div className="inline-flex items-center gap-2">
      {switchElement}
      <span
        className={`font-body-md text-body-md text-on-surface ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        {label}
      </span>
    </div>
  );
};
