import { type InputHTMLAttributes, type ReactNode, useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
  fullWidth?: boolean;
}

export default function Input({
  label,
  error,
  leftIcon,
  rightElement,
  fullWidth = true,
  type,
  className = "",
  id,
  ...rest
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className={`flex flex-col gap-1.5 ${fullWidth ? "w-full" : ""}`}>
      {label && (
        <div className="flex items-center justify-between">
          <label
            htmlFor={inputId}
            className="font-label text-xs font-semibold uppercase tracking-widest text-primary"
          >
            {label}
          </label>
          {rightElement}
        </div>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          type={isPassword && showPassword ? "text" : type}
          className={`
            w-full py-2.5
            ${leftIcon ? "pl-8 pr-0" : "px-0"}
            bg-transparent
            border-0 border-b-2
            font-body text-sm text-primary placeholder:text-neutral-400
            transition-colors duration-200
            focus:outline-none focus:border-secondary
            ${error ? "border-error" : "border-neutral-200"}
            ${className}
          `}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-primary transition-colors"
            tabIndex={-1}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        )}
      </div>
      {error && (
        <p className="text-xs text-error font-body mt-0.5">{error}</p>
      )}
    </div>
  );
}
