import type { ReactNode } from "react";

type BadgeVariant = "primary" | "secondary" | "tertiary" | "error" | "neutral" | "custom";

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  color?: string;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  primary: "bg-primary text-white",
  secondary: "bg-secondary-100 text-secondary-700 border border-secondary-300",
  tertiary: "bg-tertiary-100 text-tertiary-700 border border-tertiary-300",
  error: "bg-red-50 text-error border border-red-200",
  neutral: "bg-neutral-100 text-neutral-600 border border-neutral-200",
  custom: "",
};

export default function Badge({
  children,
  variant = "neutral",
  color,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-0.5
        font-label text-[10px] font-semibold uppercase tracking-widest
        rounded-sm whitespace-nowrap
        ${variant !== "custom" ? variantClasses[variant] : ""}
        ${className}
      `}
      style={
        variant === "custom" && color
          ? { backgroundColor: `${color}15`, color, border: `1px solid ${color}40` }
          : undefined
      }
    >
      {children}
    </span>
  );
}
