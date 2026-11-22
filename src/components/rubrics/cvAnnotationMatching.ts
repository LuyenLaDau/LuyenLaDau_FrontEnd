import type { CvAnnotation } from "../../services/cvEvaluationService";

export interface AnnotationBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MatchedAnnotation {
  annotation: CvAnnotation;
  index: number;
  boxes: AnnotationBox[];
}

function normalizeText(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s/g, " ");
}

/** Match source characters to PDF.js text nodes so marks hug the target phrase. */
export function matchCvAnnotations(
  textLayer: HTMLElement,
  pageElement: HTMLElement,
  annotations: CvAnnotation[],
): MatchedAnnotation[] {
  const positions: Array<{ node: Text; offset: number }> = [];
  let searchable = "";
  for (const span of textLayer.querySelectorAll("span")) {
    const node = span.firstChild;
    if (!(node instanceof Text)) continue;
    for (let offset = 0; offset < node.length; offset++) {
      for (const char of normalizeText(node.data[offset])) {
        if (char === " " && searchable.endsWith(" ")) continue;
        searchable += char;
        positions.push({ node, offset });
      }
    }
  }

  const pageRect = pageElement.getBoundingClientRect();
  return annotations.flatMap((annotation, index) => {
    const phrase = normalizeText(annotation.targetPhrase || annotation.target_phrase || "").replace(/\s+/g, " ").trim();
    if (phrase.length < 2) return [];
    const matchIndex = searchable.indexOf(phrase);
    const first = positions[matchIndex];
    const last = positions[matchIndex + phrase.length - 1];
    if (!first || !last) return [];
    const range = document.createRange();
    range.setStart(first.node, first.offset);
    range.setEnd(last.node, last.offset + 1);
    const boxes = Array.from(range.getClientRects())
      .filter(rect => rect.width > 0 && rect.height > 0)
      .map(rect => ({
        x: rect.left - pageRect.left,
        y: rect.top - pageRect.top,
        width: rect.width,
        height: rect.height,
      }));
    return boxes.length ? [{ annotation, index, boxes }] : [];
  });
}
