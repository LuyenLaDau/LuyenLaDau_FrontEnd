import { type ButtonHTMLAttributes, type ReactNode } from "react";

type IconButtonVariant = "default" | "primary" | "secondary" | "tertiary" | "error" | "ghost";
type IconButtonSize = "sm" | "md" | "lg";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  label?: string;
}

const variantClasses: Record<IconButtonVariant, string> = {
  default:
    "bg-neutral-50 text-primary border border-neutral-200 hover:bg-neutral-100 hover:text-primary-50 active:bg-neutral-200 active:text-primary",
  primary:
    "bg-primary text-white border border-primary hover:bg-primary-600 active:bg-primary-700",
  secondary:
    "bg-secondary-50 text-secondary-700 border border-secondary-200 hover:bg-secondary-100 active:bg-secondary-200",
  tertiary:
    "bg-[#edf4e9] text-[#4C6B4F] border border-[#b6c5b1] hover:bg-[#e0ebdb] active:bg-[#d2e1cc]",
  error:
    "bg-red-50 text-error border border-red-200 hover:bg-red-100 active:bg-red-200",
  ghost:
    "bg-transparent text-neutral-500 border border-transparent hover:bg-neutral-50 hover:text-primary active:bg-neutral-100",
};

const sizeClasses: Record<IconButtonSize, string> = {
  sm: "w-8 h-8 text-base",
  md: "w-10 h-10 text-base",
  lg: "w-12 h-12 text-lg",
};

export default function IconButton({
  icon,
  variant = "default",
  size = "md",
  label,
  className = "",
  disabled,
  ...rest
}: IconButtonProps) {
  return (
    <button
      className={`
        ui-icon-button
        inline-flex items-center justify-center
        rounded-sm
        transition-[color,background-color,border-color,box-shadow,translate] duration-[var(--dur-fast)] ease-[var(--ease-out)]
        focus:outline-none focus:ring-2 focus:ring-secondary/50 focus:ring-offset-1
        disabled:opacity-50 disabled:cursor-not-allowed
        cursor-pointer
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${className}
      `}
      disabled={disabled}
      aria-label={label}
      title={label}
      {...rest}
    >
      {icon}
    </button>
  );
}
