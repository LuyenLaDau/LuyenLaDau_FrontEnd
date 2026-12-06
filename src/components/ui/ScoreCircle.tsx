import type { CSSProperties } from "react";
import { useCountUp } from "../../hooks/useMotion";

interface ScoreCircleProps {
  score: number;
  maxScore: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function ScoreCircle({
  score,
  maxScore,
  size = "md",
  className = "",
}: ScoreCircleProps) {
  const safeMax = maxScore > 0 ? maxScore : 100;
  const ratio = Math.min(Math.max(score / safeMax, 0), 1);
  const percentage = ratio * 100;
  const animatedScore = useCountUp(score, 640);

  let colorClass = "text-error";
  let strokeColor = "var(--color-error, #D32F2F)";
  if (percentage >= 80) {
    colorClass = "text-tertiary";
    strokeColor = "var(--color-tertiary, #4C6B4F)";
  } else if (percentage >= 60) {
    colorClass = "text-secondary";
    strokeColor = "var(--color-secondary, #8A6D1F)";
  }

  const sizePx = { sm: 64, md: 96, lg: 128 }[size];
  const strokeWidth = { sm: 4, md: 5, lg: 6 }[size];
  const radius = (sizePx - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  const sizeClasses = {
    sm: "w-16 h-16",
    md: "w-24 h-24",
    lg: "w-32 h-32",
  };

  const fontClasses = {
    sm: "text-lg",
    md: "text-3xl",
    lg: "text-4xl",
  };

  const subFontClasses = {
    sm: "text-base",
    md: "text-base",
    lg: "text-lg",
  };

  return (
    <div
      className={`relative ${sizeClasses[size]} flex items-center justify-center rounded-full ${className}`}
      role="img"
      aria-label={`Điểm ${score}/${maxScore}`}
    >
      <svg
        width={sizePx}
        height={sizePx}
        viewBox={`0 0 ${sizePx} ${sizePx}`}
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={sizePx / 2}
          cy={sizePx / 2}
          r={radius}
          fill="none"
          stroke="var(--color-neutral-200, #d8d4c8)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={sizePx / 2}
          cy={sizePx / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="butt"
          className="score-circle__ring-progress"
          style={{ "--ring-circumference": circumference } as CSSProperties}
        />
      </svg>
      <div className="relative text-center" aria-hidden="true">
        <span className={`font-headline font-extrabold ${fontClasses[size]} ${colorClass}`}>
          {animatedScore}
        </span>
        <span className={`font-headline ${subFontClasses[size]} text-neutral-400`}>
          /{maxScore}
        </span>
      </div>
    </div>
  );
}
