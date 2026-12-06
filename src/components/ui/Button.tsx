import { type ButtonHTMLAttributes, type ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "inverted" | "outlined";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#8A6D1F] text-[#F7F4EC] border border-[#1C1C1C] hover:bg-[#1C1C1C] hover:text-[#F7F4EC]",
  secondary:
    "bg-[#1C1C1C] text-[#F7F4EC] border border-[#1C1C1C] hover:bg-[#8A6D1F] hover:text-[#F7F4EC]",
  inverted:
    "bg-transparent text-[#1C1C1C] border border-[#1C1C1C] hover:bg-[#1C1C1C] hover:text-[#F7F4EC]",
  outlined:
    "bg-transparent text-[#1C1C1C] border border-[#1C1C1C] hover:bg-[#1C1C1C] hover:text-[#F7F4EC]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-1.5 text-base",
  md: "px-6 py-2.5 text-base",
  lg: "px-8 py-3.5 text-base",
};

export default function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  className = "",
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`
        ui-button
        inline-flex items-center justify-center gap-2
        font-label font-bold uppercase tracking-wider
        rounded-none
        transition-[color,background-color,border-color,box-shadow,translate] duration-[var(--dur-fast)] ease-[var(--ease-out)]
        focus:outline-none focus:ring-2 focus:ring-[#8A6D1F] focus:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${fullWidth ? "w-full" : ""}
        ${className}
      `}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...rest}
    >
      {isLoading ? (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        leftIcon
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
}
