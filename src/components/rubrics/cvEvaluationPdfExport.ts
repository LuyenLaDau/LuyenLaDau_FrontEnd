import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import rough from "roughjs";
import { cvEvaluationService, type CvAnnotation, type CvStructuredData, type CvEvaluationDetailResponse } from "../../services/cvEvaluationService";
import { matchCvAnnotations, type MatchedAnnotation } from "./cvAnnotationMatching";
import { cvInkStyle } from "./cvInkStyle";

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
      if (ctx.measureText(word).width > maxWidth) {
        if (line) lines.push(line);
        line = "";
        for (const character of Array.from(word)) {
          if (line && ctx.measureText(line + character).width > maxWidth) {
            lines.push(line);
            line = "";
          }
          line += character;
        }
        continue;
      }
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
    const { shape: type, seed } = cvInkStyle(annotation);
    for (const { x, y, width, height } of boxes) {
      const options = { stroke: color, strokeWidth: 2.5, roughness: 1.2, seed };
      if (type === "circle") pen.ellipse(x + width / 2, y + height / 2, width + 8, height + 6, options);
      else if (type === "box") pen.rectangle(x - 3, y - 2, width + 6, height + 5, options);
      else if (type === "bracket") pen.path(`M ${x - 3} ${y - 2} L ${x - 7} ${y - 2} L ${x - 7} ${y + height + 3} L ${x - 3} ${y + height + 3}`, options);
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
      } else {
        pen.line(x, y + height + 2, x + width, y + height + 2, options);
        if (type === "double_underline") pen.line(x, y + height + 6, x + width, y + height + 6, { ...options, seed: seed + 1 });
      }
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
  root.style.setProperty("--total-scale-factor", String(viewport.scale * viewport.userUnit));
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
  annotation: CvAnnotation;
  match?: MatchedAnnotation;
  top: number;
  height: number;
  lines: string[][];
}

function layoutNotes(ctx: CanvasRenderingContext2D, matches: MatchedAnnotation[], pageHeight: number): PlacedNote[][] {
  const pages: PlacedNote[][] = [[]];
  let bottom = 48;
  for (const match of matches.filter(item => item.annotation.comment || item.annotation.replacementText || item.annotation.replacement_text)
    .sort((a, b) => a.boxes[0].y - b.boxes[0].y)) {
      ctx.font = "20px 'Be Vietnam Pro', sans-serif";
      const lines = noteText(match.annotation).map(text => linesFor(ctx, text, NOTE_WIDTH - 42));
      const maxLines = Math.max(1, Math.floor((pageHeight - 110) / 27));
      const flatLines = lines.flatMap((group, index) => group.map(line => ({ line, index })));
      for (let start = 0; start < flatLines.length; start += maxLines) {
        const chunk = flatLines.slice(start, start + maxLines);
        const groups: string[][] = [];
        let previous = -1;
        for (const part of chunk) {
          if (part.index !== previous) groups.push([]);
          groups[groups.length - 1].push(part.line);
          previous = part.index;
        }
        const height = 20 + groups.reduce((sum, group) => sum + group.length * 27 + 6, 0);
        const latestTop = Math.max(48, pageHeight - height - 18);
        if (bottom > latestTop && pages[pages.length - 1].length) {
          pages.push([]);
          bottom = 48;
        }
        const top = Math.max(bottom, Math.min(match.boxes[0].y - 12, latestTop));
        bottom = top + height + 12;
        pages[pages.length - 1].push({ annotation: match.annotation, match, top, height, lines: groups });
      }
  }
  return pages;
}

function drawNotes(ctx: CanvasRenderingContext2D, notes: PlacedNote[], pageWidth: number): void {
  for (const { annotation, match, top, height, lines } of notes) {
    const color = colorFor(annotation);
    if (match) {
      const anchor = match.boxes[0];
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.min(anchor.x + anchor.width + 4, pageWidth), anchor.y + anchor.height / 2);
      ctx.quadraticCurveTo(pageWidth + 5, anchor.y + anchor.height / 2, pageWidth + 18, top + 20);
      ctx.stroke();
    }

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

async function addCanvasPage(pdf: import("pdf-lib").PDFDocument, imageCanvas: HTMLCanvasElement): Promise<void> {
  const image = await pdf.embedPng(imageCanvas.toDataURL("image/png"));
  const page = pdf.addPage([imageCanvas.width / EXPORT_SCALE, imageCanvas.height / EXPORT_SCALE]);
  page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
}

function reportCanvases(report: CvEvaluationDetailResponse): HTMLCanvasElement[] {
  const pages: HTMLCanvasElement[] = [];
  let sheet = canvas(1190, 1684);
  let ctx = sheet.getContext("2d")!;
  let y = 90;
  const newPage = () => {
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, sheet.width, sheet.height);
  };
  newPage();
  const write = (value: string, font: string, color: string, lineHeight: number, gap = 0) => {
    ctx.font = font;
    const lines = linesFor(ctx, value, 1050);
    for (const line of lines) {
      if (y + lineHeight > 1590) {
        pages.push(sheet);
        sheet = canvas(1190, 1684);
        ctx = sheet.getContext("2d")!;
        newPage();
        y = 90;
        ctx.font = font;
      }
      ctx.fillStyle = color;
      ctx.fillText(line, 70, y);
      y += lineHeight;
    }
    y += gap;
  };
  write("BẢN ĐÁNH GIÁ CV", "bold 34px 'Be Vietnam Pro', sans-serif", "#1c1c1c", 48, 16);
  write(`${report.candidateName || report.fileName} · ${report.targetRole}`, "24px 'Be Vietnam Pro', sans-serif", "#1c1c1c", 36, 8);
  write(`Điểm tổng: ${Math.round(report.totalScore)}/100 · ATS: ${Math.round(report.atsScore)}% · ${report.verdict}`, "bold 24px 'Be Vietnam Pro', sans-serif", "#8a6d1f", 36, 18);
  write(`Kỹ năng: ${Math.round(report.hardSkillScore)}% · Kinh nghiệm: ${Math.round(report.experienceScore)}%`, "22px 'Be Vietnam Pro', sans-serif", "#4b5563", 34, 14);
  if (report.verdictNote) write(report.verdictNote, "22px 'Be Vietnam Pro', sans-serif", "#1c1c1c", 33, 20);
  write("TIÊU CHÍ ĐÁNH GIÁ", "bold 26px 'Be Vietnam Pro', sans-serif", "#1c1c1c", 40, 10);
  for (const rubric of report.rubrics || []) {
    write(`${rubric.name}: ${rubric.score}/${rubric.maxScore ?? rubric.max_score ?? 20}`, "bold 22px 'Be Vietnam Pro', sans-serif", "#1c1c1c", 34, 4);
    let feedback: unknown = rubric.feedback;
    if (typeof feedback === "string" && (feedback.trim().startsWith("[") || feedback.trim().startsWith("{"))) {
      try { feedback = JSON.parse(feedback); } catch { /* Keep the original text. */ }
    }
    if (Array.isArray(feedback)) feedback = feedback.map(item => typeof item === "string" ? item : item?.comment || "").filter(Boolean).join(" — ");
    else if (feedback && typeof feedback === "object") feedback = "comment" in feedback ? String(feedback.comment || "") : JSON.stringify(feedback);
    feedback = String(feedback || "").replace(/<[^>]+>/g, "").trim();
    write(String(feedback), "21px 'Be Vietnam Pro', sans-serif", "#4b5563", 32, 22);
  }
  pages.push(sheet);
  return pages;
}

function downloadBlob(blob: Blob, fileName: string, report = false): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName.replace(/\.[^.]+$/, "")}-${report ? "ban-danh-gia" : "danh-gia"}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const activeExports = new Map<string, Promise<void>>();

export function downloadEvaluatedCvPdf(
  evaluationId: string,
  fileName: string,
  annotations: CvAnnotation[],
  structured?: CvStructuredData | null,
  report?: CvEvaluationDetailResponse,
  scope: "account" | "trial" = "account",
): Promise<void> {
  const key = `${scope}:${evaluationId}`;
  const active = activeExports.get(key);
  if (active) return active;
  const operation = exportCvPdf(evaluationId, fileName, annotations, structured, report, scope)
    .finally(() => activeExports.delete(key));
  activeExports.set(key, operation);
  return operation;
}

async function appendNotePages(pdf: import("pdf-lib").PDFDocument, groups: PlacedNote[][], title: string): Promise<void> {
  if (!groups.some(group => group.length)) return;
  let sheet = canvas(1190, 1684);
  let ctx = sheet.getContext("2d")!;
  let y = 100;
  const heading = () => {
    ctx.fillStyle = "#fffdf8"; ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.fillStyle = "#4b5563"; ctx.font = "bold 24px 'Be Vietnam Pro', sans-serif";
    ctx.fillText(title, 70, 55);
  };
  heading();
  for (const note of groups.flat()) {
    for (const [index, lines] of note.lines.entries()) {
      const font = `${index === 0 ? "bold" : "normal"} 20px 'Be Vietnam Pro', sans-serif`;
      ctx.font = font;
      for (const line of linesFor(ctx, lines.join(" "), 1050)) {
        if (y + 28 > sheet.height - 60) {
          await addCanvasPage(pdf, sheet);
          sheet = canvas(1190, 1684); ctx = sheet.getContext("2d")!; heading(); y = 100;
        }
        ctx.font = font; ctx.fillStyle = colorFor(note.annotation); ctx.fillText(line, 70, y); y += 28;
      }
      y += 6;
    }
    y += 18;
  }
  await addCanvasPage(pdf, sheet);
}

async function exportCvPdf(
  evaluationId: string,
  fileName: string,
  annotations: CvAnnotation[],
  structured?: CvStructuredData | null,
  report?: CvEvaluationDetailResponse,
  scope: "account" | "trial" = "account",
): Promise<void> {
  const { PDFDocument } = await import("pdf-lib");
  const outputPdf = await PDFDocument.create();
  const appendices: Array<{ groups: PlacedNote[][]; title: string }> = [];
  try {
    await document.fonts.load("20px 'Be Vietnam Pro'", "Nhận xét đánh giá tiếng Việt");
    await document.fonts.load("bold 20px 'Be Vietnam Pro'", "Nhận xét đánh giá tiếng Việt");
  } catch { /* The canvas falls back to a system font when the web font is unavailable. */ }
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
    const pageCount = Math.max(1, Math.ceil(allLines.length / 44));
    const assigned = Array.from({ length: pageCount }, () => [] as MatchedAnnotation[]);
    const unplaced: CvAnnotation[] = [];
    const normalized = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    annotations.forEach((annotation, index) => {
      const phrase = (annotation.targetPhrase || annotation.target_phrase || "").split(/[,(]/)[0].trim();
      const token = normalized(phrase).split(/\s+/).find(word => word.length >= 5) || normalized(phrase);
      const lineIndex = allLines.findIndex(line => token && normalized(line).includes(token));
      if (lineIndex < 0) { unplaced.push(annotation); return; }
      const pageIndex = Math.floor(lineIndex / 44);
      const line = allLines[lineIndex];
      const exactIndex = line.toLowerCase().indexOf(phrase.toLowerCase());
      const x = exactIndex >= 0 ? 65 + measure.measureText(line.slice(0, exactIndex)).width : 65;
      const width = exactIndex >= 0 ? measure.measureText(phrase).width : measure.measureText(line).width;
      assigned[pageIndex].push({ annotation, index, boxes: [{ x, y: 68 + (lineIndex % 44) * 35, width, height: 27 }] });
    });
    for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
      const base = canvas(1190, 1684);
      const ctx = base.getContext("2d")!;
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(0, 0, base.width, base.height);
      ctx.fillStyle = "#1c1c1c";
      ctx.font = "22px 'Be Vietnam Pro', sans-serif";
      allLines.slice(pageIndex * 44, (pageIndex + 1) * 44).forEach((line, index) => ctx.fillText(line, 65, 90 + index * 35));
      const notes = layoutNotes(measure, assigned[pageIndex], base.height);
      for (const group of notes.slice(0, 1)) {
        const output = canvas(base.width + NOTE_WIDTH, base.height);
        const outputCtx = output.getContext("2d")!;
        outputCtx.fillStyle = "#fffdf8";
        outputCtx.fillRect(0, 0, output.width, output.height);
        outputCtx.drawImage(base, 0, 0);
        drawPenMarks(output, assigned[pageIndex]);
        drawNotes(outputCtx, group, base.width);
        await addCanvasPage(outputPdf, output);
      }
      appendices.push({ groups: notes.slice(1), title: `NHẬN XÉT TIẾP · TRANG CV ${pageIndex + 1}` });
    }
    if (unplaced.length) {
      const looseMatches = unplaced.map((annotation, index) => ({ annotation, index, boxes: [{ x: 0, y: 48, width: 0, height: 0 }] }));
      appendices.push({ groups: layoutNotes(measure, looseMatches, 1684), title: "NHẬN XÉT CHƯA XÁC ĐỊNH VỊ TRÍ" });
    }
  } else {
    const original = await cvEvaluationService.downloadOriginal(evaluationId, scope);
    const task = pdfjsLib.getDocument({ data: new Uint8Array(await original.arrayBuffer()) });
    const sourcePdf = await task.promise;
    const matched = new Set<number>();
    try {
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
        const notePages = layoutNotes(measure, pageAnnotations, base.height);
        for (const notes of notePages.slice(0, 1)) {
          const output = canvas(pageWidth + NOTE_WIDTH, base.height);
          const ctx = output.getContext("2d")!;
          ctx.fillStyle = "#fffdf8";
          ctx.fillRect(0, 0, output.width, output.height);
          ctx.drawImage(base, 0, 0);
          drawPenMarks(output, pageAnnotations);
          drawNotes(ctx, notes, pageWidth);
          await addCanvasPage(outputPdf, output);
        }
        appendices.push({ groups: notePages.slice(1), title: `NHẬN XÉT TIẾP · TRANG CV ${pageNumber}` });
      }
      const unmatched = annotations.filter((annotation, index) =>
        !matched.has(index) && (annotation.comment || annotation.replacementText || annotation.replacement_text)
      );
      if (unmatched.length) {
        const measure = canvas(1, 1).getContext("2d")!;
        const looseMatches = unmatched.map((annotation, index) => ({
          annotation, index, boxes: [{ x: 0, y: 48, width: 0, height: 0 }],
        }));
        appendices.push({ groups: layoutNotes(measure, looseMatches, 1684), title: "NHẬN XÉT CHƯA XÁC ĐỊNH VỊ TRÍ" });
      }
    } finally {
      await task.destroy();
    }
  }
  for (const appendix of appendices) await appendNotePages(outputPdf, appendix.groups, appendix.title);
  if (report) {
    for (const reportPage of reportCanvases(report)) await addCanvasPage(outputPdf, reportPage);
  }
  const bytes = await outputPdf.save();
  downloadBlob(new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }), fileName, !!report);
}
