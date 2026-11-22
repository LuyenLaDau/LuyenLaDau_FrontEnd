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
  const percentage = (score / maxScore) * 100;

  let colorClass = "text-error";
  if (percentage >= 80) colorClass = "text-tertiary";
  else if (percentage >= 60) colorClass = "text-secondary";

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
      className={`
        ${sizeClasses[size]}
        flex items-center justify-center
        rounded-full border-3
        ${percentage >= 80 ? "border-tertiary" : percentage >= 60 ? "border-secondary" : "border-error"}
        ${className}
      `}
    >
      <div className="text-center">
        <span className={`font-headline font-extrabold ${fontClasses[size]} ${colorClass}`}>
          {score}
        </span>
        <span className={`font-headline ${subFontClasses[size]} text-neutral-400`}>
          /{maxScore}
        </span>
      </div>
    </div>
  );
}
