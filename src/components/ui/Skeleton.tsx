import type { CSSProperties, ReactNode } from "react";

export type SkeletonVariant = "text" | "circular" | "rectangular" | "rounded";
export type SkeletonAnimation = "shimmer" | "pulse" | "none";

export interface SkeletonProps {
  variant?: SkeletonVariant;
  animation?: SkeletonAnimation;
  width?: string | number;
  height?: string | number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export default function Skeleton({
  variant = "text",
  animation = "shimmer",
  width,
  height,
  className = "",
  style,
  children,
}: SkeletonProps) {
  const getVariantClass = () => {
    switch (variant) {
      case "circular":
        return "rounded-full";
      case "rounded":
        return "rounded-md";
      case "rectangular":
        return "rounded-none";
      case "text":
      default:
        return "rounded-none h-4";
    }
  };

  const getAnimationClass = () => {
    switch (animation) {
      case "shimmer":
        return "skeleton-shimmer";
      case "pulse":
        return "animate-pulse bg-black/10";
      case "none":
      default:
        return "bg-black/5";
    }
  };

  const computedStyle: CSSProperties = {
    width: width !== undefined ? (typeof width === "number" ? `${width}px` : width) : undefined,
    height: height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined,
    ...style,
  };

  return (
    <div
      className={`skeleton-base ${getVariantClass()} ${getAnimationClass()} ${className}`}
      style={computedStyle}
      aria-hidden="true"
    >
      {children}
    </div>
  );
}
