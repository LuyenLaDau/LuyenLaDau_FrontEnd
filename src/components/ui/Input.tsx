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
            className="font-label text-base font-bold uppercase tracking-wider text-[#1C1C1C]"
          >
            {label}
          </label>
          {rightElement}
        </div>
      )}
      <div className={`relative ${error ? "motion-shake" : ""}`}>
        {leftIcon && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 text-charcoal/60 pointer-events-none">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          type={isPassword && showPassword ? "text" : type}
          className={`
            w-full py-2.5
            ${leftIcon ? "pl-8 pr-0" : "px-0"}
            ${isPassword ? "password-input pr-10!" : ""}
            bg-transparent
            border-0 border-b-2
            font-body text-base text-[#1C1C1C] placeholder:text-charcoal/50
            transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out)]
            focus:outline-none focus:border-[#8A6D1F]
            ${error ? "border-[#D32F2F]" : "border-[#1C1C1C]"}
            ${className}
          `}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            disabled={rest.disabled}
            onClick={() => setShowPassword(!showPassword)}
            className="password-toggle absolute right-0 top-1/2 -translate-y-1/2 p-1 text-charcoal/60 hover:text-[#8A6D1F] transition-colors"
            aria-pressed={showPassword}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          >
            {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        )}
      </div>
      {error && (
        <p className="text-base text-[#D32F2F] font-body mt-0.5 motion-enter-subtle">{error}</p>
      )}
    </div>
  );
}
