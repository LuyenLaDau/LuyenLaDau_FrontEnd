import type { CvAnnotation } from "../../services/cvEvaluationService";

export type CvInkShape = "circle" | "box" | "bracket" | "underline" | "double_underline" | "wavy_underline" | "checkmark" | "strikethrough";

/** A stable visual choice keeps the same note recognizable on screen and in exports. */
export function cvInkStyle(annotation: CvAnnotation): { shape: CvInkShape; seed: number } {
  const key = [annotation.targetBulletId || annotation.target_bullet_id, annotation.targetPhrase || annotation.target_phrase, annotation.comment].join("|");
  let hash = 2166136261;
  for (const character of key) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  const seed = (hash >>> 0) % 2147483646 + 1;
  if (annotation.replacementText || annotation.replacement_text || annotation.annotationType === "strikethrough" || annotation.annotation_type === "strikethrough") {
    return { shape: "strikethrough", seed };
  }
  const choices: CvInkShape[] = annotation.sentiment === "good"
    ? ["circle", "box", "underline", "double_underline", "bracket", "checkmark"]
    : ["circle", "box", "wavy_underline", "double_underline", "bracket"];
  return { shape: choices[seed % choices.length], seed };
}
