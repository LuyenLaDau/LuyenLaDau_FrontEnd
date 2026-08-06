import type { ReactNode } from "react";

type BadgeVariant = "primary" | "secondary" | "tertiary" | "error" | "neutral" | "custom";

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  color?: string;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  primary: "bg-[#1C1C1C] text-[#F7F4EC] border border-[#1C1C1C]",
  secondary: "bg-[#F7F4EC] text-[#8A6D1F] border border-[#1C1C1C]",
  tertiary: "bg-[#F7F4EC] text-[#2E7D32] border border-[#1C1C1C]",
  error: "bg-[#F7F4EC] text-[#D32F2F] border border-[#D32F2F]",
  neutral: "bg-[#F7F4EC] text-[#1C1C1C] border border-[#1C1C1C]",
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
        font-label text-[10px] font-bold uppercase tracking-wider
        rounded-none whitespace-nowrap
        ${variant !== "custom" ? variantClasses[variant] : ""}
        ${className}
      `}
      style={
        variant === "custom" && color
          ? { backgroundColor: `${color}15`, color, border: `1px solid ${color}` }
          : undefined
      }
    >
      {children}
    </span>
  );
}
