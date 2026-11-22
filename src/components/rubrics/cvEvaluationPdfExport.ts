import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import rough from "roughjs";
import { cvEvaluationService, type CvAnnotation, type CvStructuredData } from "../../services/cvEvaluationService";
import { matchCvAnnotations, type MatchedAnnotation } from "./cvAnnotationMatching";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const EXPORT_SCALE = 2;
const NOTE_WIDTH = 360;

function colorFor(annotation: CvAnnotation): string {
  return annotation.sentiment === "good" ? "#2e7d32" : annotation.sentiment === "warning" ? "#8a6d1f" : "#b23a2e";
}

function canvas(width: number, height: number): HTMLCanvasElement {
  const element = document.createElement("canvas");
  element.width = Math.ceil(width);
  element.height = Math.ceil(height);
  return element;
}

function linesFor(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function noteText(annotation: CvAnnotation): string[] {
  const phrase = annotation.targetPhrase || annotation.target_phrase || "";
  const replacement = annotation.replacementText || annotation.replacement_text;
  return [phrase, annotation.comment || "", replacement ? `Gợi ý: ${replacement}` : ""].filter(Boolean);
}

function drawPenMarks(ctxCanvas: HTMLCanvasElement, matches: MatchedAnnotation[]): void {
  const pen = rough.canvas(ctxCanvas);
  for (const { annotation, boxes } of matches) {
    const color = colorFor(annotation);
    const type = annotation.replacementText || annotation.replacement_text
      ? "strikethrough" : annotation.annotationType || annotation.annotation_type || "wavy_underline";
    for (const { x, y, width, height } of boxes) {
      const options = { stroke: color, strokeWidth: 2.5, roughness: 1.2 };
      if (type === "circle") pen.ellipse(x + width / 2, y + height / 2, width + 8, height + 6, options);
      else if (type === "strikethrough") pen.line(x - 2, y + height / 2, x + width + 2, y + height / 2, options);
      else if (type === "checkmark") {
        const markX = Math.min(x + width + 3, ctxCanvas.width - 18);
        pen.line(markX, y + 7, markX + 5, y + 13, options);
        pen.line(markX + 5, y + 13, markX + 15, y + 2, options);
      } else if (type === "wavy_underline") {
        let path = `M ${x} ${y + height + 2}`;
        for (let offset = 6; offset < width; offset += 6) {
          path += ` L ${x + offset} ${y + height + (Math.floor(offset / 6) % 2 ? 4 : 0)}`;
        }
        path += ` L ${x + width} ${y + height + 2}`;
        pen.path(path, options);
      } else pen.line(x, y + height + 2, x + width, y + height + 2, options);
    }
  }
}

async function pageMatches(
  page: pdfjsLib.PDFPageProxy,
  viewport: pdfjsLib.PageViewport,
  annotations: CvAnnotation[],
): Promise<MatchedAnnotation[]> {
  const root = document.createElement("div");
  root.className = "authentic-cv-page-container";
  Object.assign(root.style, {
    position: "fixed", left: "-10000px", top: "0", width: `${viewport.width}px`,
    height: `${viewport.height}px`, opacity: "0", pointerEvents: "none",
  });
  const layer = document.createElement("div");
  layer.className = "textLayer";
  root.appendChild(layer);
  document.body.appendChild(root);
  try {
    const textLayer = new pdfjsLib.TextLayer({
      textContentSource: await page.getTextContent(), container: layer, viewport,
    });
    await textLayer.render();
    return matchCvAnnotations(layer, root, annotations);
  } finally {
    root.remove();
  }
}

interface PlacedNote {
  match: MatchedAnnotation;
  top: number;
  height: number;
  lines: string[][];
}

function layoutNotes(ctx: CanvasRenderingContext2D, matches: MatchedAnnotation[]): PlacedNote[] {
  let bottom = 18;
  return matches.filter(match => match.annotation.comment || match.annotation.replacementText || match.annotation.replacement_text)
    .sort((a, b) => a.boxes[0].y - b.boxes[0].y)
    .map(match => {
      ctx.font = "20px 'Be Vietnam Pro', sans-serif";
      const lines = noteText(match.annotation).map(text => linesFor(ctx, text, NOTE_WIDTH - 42));
      const height = 20 + lines.reduce((sum, group) => sum + group.length * 27 + 6, 0);
      const top = Math.max(match.boxes[0].y - 12, bottom);
      bottom = top + height + 12;
      return { match, top, height, lines };
    });
}

function drawNotes(ctx: CanvasRenderingContext2D, notes: PlacedNote[], pageWidth: number): void {
  for (const { match, top, height, lines } of notes) {
    const color = colorFor(match.annotation);
    const anchor = match.boxes[0];
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.min(anchor.x + anchor.width + 4, pageWidth), anchor.y + anchor.height / 2);
    ctx.quadraticCurveTo(pageWidth + 5, anchor.y + anchor.height / 2, pageWidth + 18, top + 20);
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,.94)";
    ctx.fillRect(pageWidth + 14, top, NOTE_WIDTH - 28, height);
    ctx.fillStyle = color;
    ctx.fillRect(pageWidth + 14, top, 3, height);
    let y = top + 26;
    lines.forEach((group, index) => {
      ctx.font = `${index === 0 ? "bold" : "normal"} 20px 'Be Vietnam Pro', sans-serif`;
      for (const line of group) {
        ctx.fillText(line, pageWidth + 25, y);
        y += 27;
      }
      y += 6;
    });
  }
}

function appendixCanvas(annotations: CvAnnotation[], title = "Ghi chú đánh giá chưa gắn vào PDF"): HTMLCanvasElement {
  const width = 1190;
  const measure = canvas(1, 1).getContext("2d")!;
  measure.font = "22px 'Be Vietnam Pro', sans-serif";
  const entries = annotations.map(annotation => ({
    annotation,
    lines: noteText(annotation).flatMap(text => linesFor(measure, text, width - 140)),
  }));
  const height = Math.max(800, 130 + entries.reduce((sum, entry) => sum + 28 + entry.lines.length * 32 + 20, 0));
  const output = canvas(width, height);
  const ctx = output.getContext("2d")!;
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#1c1c1c";
  ctx.font = "bold 30px 'Be Vietnam Pro', sans-serif";
  ctx.fillText(title, 60, 70);
  let y = 120;
  entries.forEach(({ annotation, lines }, index) => {
    ctx.fillStyle = colorFor(annotation);
    ctx.font = "bold 22px 'Be Vietnam Pro', sans-serif";
    ctx.fillText(`${index + 1}.`, 60, y);
    ctx.font = "22px 'Be Vietnam Pro', sans-serif";
    for (const line of lines) {
      ctx.fillText(line, 100, y);
      y += 32;
    }
    y += 48;
  });
  return output;
}

async function addCanvasPage(pdf: import("pdf-lib").PDFDocument, imageCanvas: HTMLCanvasElement): Promise<void> {
  const image = await pdf.embedPng(imageCanvas.toDataURL("image/png"));
  const page = pdf.addPage([imageCanvas.width / EXPORT_SCALE, imageCanvas.height / EXPORT_SCALE]);
  page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName.replace(/\.[^.]+$/, "")}-danh-gia.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function downloadEvaluatedCvPdf(
  evaluationId: string,
  fileName: string,
  annotations: CvAnnotation[],
  structured?: CvStructuredData | null,
): Promise<void> {
  const { PDFDocument } = await import("pdf-lib");
  const outputPdf = await PDFDocument.create();
  if (!/\.pdf$/i.test(fileName)) {
    const details = [
      structured?.candidate?.name || fileName,
      [structured?.candidate?.email, structured?.candidate?.phone, structured?.candidate?.location].filter(Boolean).join(" · "),
      "TÓM TẮT", structured?.summary_text || "",
      "KỸ NĂNG", (structured?.skills || structured?.extracted_skills || []).join(", "),
      "KINH NGHIỆM", ...(structured?.experience || []).flatMap(job => [
        `${job.title} · ${job.company} · ${job.period}`, ...job.bullets.map(bullet => `• ${bullet.text}`),
      ]),
      "DỰ ÁN", ...(structured?.projects || []).flatMap(project => [
        project.title, project.description, project.stack, ...(project.bullets || []).map(bullet => `• ${bullet.text}`),
      ]),
      "HỌC VẤN", ...(structured?.education_list?.length ? structured.education_list : structured?.education ? [structured.education] : [])
        .map(item => `${item.school} · ${item.degree} · ${item.period} · ${item.details || ""}`),
      "CHỨNG CHỈ", ...(structured?.certifications || []).map(item => `${item.name} · ${item.issuer || ""} · ${item.period || ""}`),
    ].filter(Boolean);
    const measure = canvas(1, 1).getContext("2d")!;
    measure.font = "22px 'Be Vietnam Pro', sans-serif";
    const allLines = details.flatMap(text => linesFor(measure, text, 1030));
    for (let start = 0; start < allLines.length; start += 44) {
      const pageCanvas = canvas(1190, 1684);
      const ctx = pageCanvas.getContext("2d")!;
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
      ctx.fillStyle = "#1c1c1c";
      ctx.font = "22px 'Be Vietnam Pro', sans-serif";
      allLines.slice(start, start + 44).forEach((line, index) => ctx.fillText(line, 65, 90 + index * 35));
      await addCanvasPage(outputPdf, pageCanvas);
    }
    if (annotations.length) await addCanvasPage(outputPdf, appendixCanvas(annotations, "Nhận xét theo nội dung CV"));
  } else {
    const original = await cvEvaluationService.downloadOriginal(evaluationId);
    const task = pdfjsLib.getDocument({ data: new Uint8Array(await original.arrayBuffer()) });
    const sourcePdf = await task.promise;
    const matched = new Set<number>();
    try {
      await document.fonts.ready;
      for (let pageNumber = 1; pageNumber <= sourcePdf.numPages; pageNumber++) {
        const page = await sourcePdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: EXPORT_SCALE });
        const pageWidth = Math.ceil(viewport.width);
        const base = canvas(pageWidth, viewport.height);
        const baseContext = base.getContext("2d")!;
        await page.render({ canvas: base, canvasContext: baseContext, viewport }).promise;
        const candidates = await pageMatches(page, viewport, annotations);
        const pageAnnotations = candidates.filter(match => !matched.has(match.index));
        pageAnnotations.forEach(match => matched.add(match.index));
        const measure = canvas(1, 1).getContext("2d")!;
        const notes = layoutNotes(measure, pageAnnotations);
        const height = Math.ceil(Math.max(viewport.height, ...notes.map(note => note.top + note.height + 20)));
        const output = canvas(pageWidth + NOTE_WIDTH, height);
        const ctx = output.getContext("2d")!;
        ctx.fillStyle = "#fffdf8";
        ctx.fillRect(0, 0, output.width, output.height);
        ctx.drawImage(base, 0, 0);
        drawPenMarks(output, pageAnnotations);
        drawNotes(ctx, notes, pageWidth);
        await addCanvasPage(outputPdf, output);
      }
      const unmatched = annotations.filter((annotation, index) =>
        !matched.has(index) && (annotation.comment || annotation.replacementText || annotation.replacement_text)
      );
      if (unmatched.length) await addCanvasPage(outputPdf, appendixCanvas(unmatched));
    } finally {
      await task.destroy();
    }
  }
  const bytes = await outputPdf.save();
  downloadBlob(new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }), fileName);
}
