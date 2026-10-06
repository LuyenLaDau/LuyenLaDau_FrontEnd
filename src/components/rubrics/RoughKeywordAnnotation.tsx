import React from "react";
import {
  RoughCircle,
  RoughUnderline,
  RoughStrikeThrough,
  RoughCheckMark,
} from "./RoughAnnotations";

export interface RoughKeywordAnnotationProps {
  children: React.ReactNode;
  /** Explicit annotation type or 'random' to pick between circle and underline */
  type?: "circle" | "underline" | "wavy_underline" | "strikethrough" | "checkmark" | "random";
  /** Sentiment dictates color: good = green (#16A34A), bad = red (#B23A2E), warning = yellow/amber (#D97706) */
  sentiment?: "good" | "bad" | "warning";
  /** Suggested replacement wording (written above strikethrough) */
  replacementText?: string;
  /** Handwritten teacher margin note / question */
  comment?: string;
  /** Stable seed for deterministic random choice (avoids flickering on re-renders) */
  seed?: string | number;
  /** Custom stroke color override */
  color?: string;
  className?: string;
}

/**
 * Reusable Rough.js Keyword Annotation component for CV Review.
 * Supports authentic red-pen / green-pen / yellow-pen teacher annotations:
 * - Red (#B23A2E) for improvements/critiques (bad)
 * - Green (#16A34A) for achievements/highlights (good)
 * - Amber/Yellow (#D97706) for lack of information / missing details (warning)
 * - Random or explicit choice of Circle, Wavy Underline, Strikethrough, or Checkmark.
 */
export const RoughKeywordAnnotation: React.FC<RoughKeywordAnnotationProps> = ({
  children,
  type = "random",
  sentiment = "bad",
  replacementText,
  comment,
  seed,
  color,
  className = "",
}) => {
  const strokeColor =
    color ||
    (sentiment === "good"
      ? "#16A34A"
      : sentiment === "warning"
      ? "#D97706"
      : "#B23A2E");

  // Determine actual rendered shape
  let resolvedType = type;

  // Strikethrough takes priority if replacement text is present
  if (replacementText) {
    resolvedType = "strikethrough";
  } else if (type === "random") {
    // Seeded deterministic choice between circle and wavy_underline
    const seedStr = seed !== undefined ? String(seed) : String(children);
    const hash = seedStr.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    resolvedType = hash % 2 === 0 ? "circle" : "wavy_underline";
  }

  const renderShape = () => {
    switch (resolvedType) {
      case "strikethrough":
        return (
          <span className="rough-kw-strikethrough-wrapper">
            <RoughStrikeThrough color={strokeColor} className={className}>
              {children}
            </RoughStrikeThrough>
            {replacementText && (
              <span
                className="rough-kw-replacement"
                style={{ color: strokeColor }}
                title="Gợi ý thay thế"
              >
                {replacementText}
              </span>
            )}
          </span>
        );

      case "circle":
        return (
          <RoughCircle color={strokeColor} className={className}>
            {children}
          </RoughCircle>
        );

      case "wavy_underline":
        return (
          <RoughUnderline color={strokeColor} wavy={true} className={className}>
            {children}
          </RoughUnderline>
        );

      case "underline":
        return (
          <RoughUnderline color={strokeColor} wavy={false} className={className}>
            {children}
          </RoughUnderline>
        );

      case "checkmark":
        return (
          <span className="rough-kw-checkmark-wrapper">
            <span className="rough-kw-text-highlight" style={{ color: strokeColor }}>
              {children}
            </span>
            <RoughCheckMark color={strokeColor} />
          </span>
        );

      default:
        return <span>{children}</span>;
    }
  };

  return (
    <span className={`rough-kw-annotation-root rough-kw--${sentiment}`}>
      {renderShape()}
      {comment && (
        <span
          className={`rough-kw-comment-bubble rough-kw-comment--${sentiment}`}
          style={{ color: strokeColor }}
        >
          <span className="rough-kw-comment-dash">— </span>
          {comment}
        </span>
      )}
    </span>
  );
};

export default RoughKeywordAnnotation;
