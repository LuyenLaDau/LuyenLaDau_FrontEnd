import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import apiClient from "../../api/apiClient";
import "pdfjs-dist/web/pdf_viewer.css";
import "./AuthenticCvDocumentViewer.css";
import rough from "roughjs";
import type { CvAnnotation } from "../../services/cvEvaluationService";
import { matchCvAnnotations, type MatchedAnnotation } from "./cvAnnotationMatching";
import { cvInkStyle } from "./cvInkStyle";
import { downloadEvaluatedCvPdf } from "./cvEvaluationPdfExport";
import {
  FiFileText,
  FiDownload,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const MAX_SCALE = 1.6;
const NOTE_GUTTER = 220;

export interface AuthenticCvDocumentViewerProps {
  /** Hosted document URL */
  fileUrl?: string;
  /** File name for display / downloading */
  fileName?: string;
  /** Annotations with target phrases, sentiments, and comments */
  annotations?: CvAnnotation[];
  /** Evaluation ID */
  evaluationId?: string;
}

/**
 * Authentic CV Document Viewer with Academic Paper Backdrop:
 * Layer 1 (Base): 100% Original PDF Document layout rendered via PDF.js.
 * Layer 2 (Overlay): Rough.js hand-drawn ink annotations hugged tightly to words.
 */
export const AuthenticCvDocumentViewer: React.FC<AuthenticCvDocumentViewerProps> = ({
  fileUrl,
  fileName = "candidate_cv.pdf",
  annotations = [],
  evaluationId,
}) => {
  const [attempt, setAttempt] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const viewportRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [basePageWidth, setBasePageWidth] = useState(595);
  const requestKey = `${fileUrl || ""}:${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; url?: string; doc?: pdfjsLib.PDFDocumentProxy; error?: string }>();
  const current = loaded?.key === requestKey ? loaded : undefined;
  const activeUrl = current?.url;
  const pdfDoc = current?.doc;
  const numPages = pdfDoc?.numPages || 0;
  const isLoading = !!fileUrl && !current;
  const loadError = !fileUrl ? "Bản gốc chưa được lưu. Vui lòng tải CV lên lại để xem tài liệu." : current?.error;
  useEffect(() => {
    if (!fileUrl) return;
    const controller = new AbortController();
    let blobUrl: string | undefined;
    let task: ReturnType<typeof pdfjsLib.getDocument> | undefined;
    void (async () => {
      // Only attach credentials to our private document endpoint.
      if (!/^\/(?:evaluations|trials)\/cv\/[0-9a-f-]+\/document$/i.test(fileUrl)) throw new Error("Unsupported document URL");
      const response = await apiClient.get<Blob>(fileUrl, { responseType: "blob", signal: controller.signal, withCredentials: true });
      if (controller.signal.aborted) return;
      blobUrl = URL.createObjectURL(response.data);
      const bytes = new Uint8Array(await response.data.arrayBuffer());
      if (controller.signal.aborted) return;
      task = pdfjsLib.getDocument({ data: bytes });
      const doc = await task.promise;
      if (!controller.signal.aborted) setLoaded({ key: requestKey, url: blobUrl, doc });
    })().catch(() => {
      if (!controller.signal.aborted) setLoaded({ key: requestKey, error: "Không thể tải tài liệu CV. Vui lòng thử lại." });
    });
    return () => {
      controller.abort();
      if (task) void task.destroy().catch(() => undefined);
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [fileUrl, requestKey]);

  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;
    void pdfDoc.getPage(1).then(page => {
      if (!cancelled) setBasePageWidth(page.getViewport({ scale: 1 }).width);
    });
    return () => { cancelled = true; };
  }, [pdfDoc]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const updateWidth = () => {
      const style = getComputedStyle(viewport);
      setAvailableWidth(Math.max(0, viewport.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)));
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const noteGutter = availableWidth >= 760 ? NOTE_GUTTER : 0;
  const scale = Math.min(MAX_SCALE, availableWidth > 0 ? (availableWidth - noteGutter) / basePageWidth : MAX_SCALE);
  const downloadEvaluation = async () => {
    if (!evaluationId || isExporting) return;
    setIsExporting(true);
    setExportError("");
    try {
      await downloadEvaluatedCvPdf(evaluationId, fileName, annotations, undefined, undefined, fileUrl?.startsWith("/trials/") ? "trial" : "account");
    } catch {
      setExportError("Không thể tạo CV đánh giá. Vui lòng thử lại.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="authentic-cv-viewer">
      {/* ══════════════════════════════════════
         TOOLBAR (Clean Academic Theme)
         ══════════════════════════════════════ */}
      <div className="authentic-cv-toolbar">
        <div className="authentic-cv-toolbar__left">
          <FiFileText size={16} className="authentic-cv-toolbar__icon" />
          <span className="authentic-cv-toolbar__filename">{fileName}</span>
          {numPages > 0 && (
            <span className="authentic-cv-toolbar__pages-badge">
              {numPages} trang
            </span>
          )}
        </div>

        <div className="authentic-cv-toolbar__right">
          {activeUrl && evaluationId && (
            <button type="button" onClick={downloadEvaluation} disabled={isExporting}
              className="authentic-cv-toolbar__btn" title="Tải CV kèm chú thích đánh giá">
              <FiDownload size={14} /> {isExporting ? "Đang tạo PDF..." : "Tải CV đánh giá"}
            </button>
          )}
        </div>
      </div>
      {exportError && <p className="authentic-cv-export-error" role="alert">{exportError}</p>}

      {/* ══════════════════════════════════════
         LEGEND (Natural Teacher Ink Notes)
         ══════════════════════════════════════ */}
      <div className="authentic-cv-legend">
        <span className="authentic-cv-legend__title">Ghi chú chấm điểm:</span>
        <div className="authentic-cv-legend__pill authentic-cv-legend__pill--good">
          <span className="authentic-cv-legend__dot" />
          <span>Điểm sáng chuyên môn</span>
        </div>
        <div className="authentic-cv-legend__pill authentic-cv-legend__pill--bad">
          <span className="authentic-cv-legend__dot" />
          <span>Cần điều chỉnh / sửa đổi</span>
        </div>
        <div className="authentic-cv-legend__pill authentic-cv-legend__pill--warning">
          <span className="authentic-cv-legend__dot" />
          <span>Cần bổ sung số liệu</span>
        </div>
      </div>

      {/* ══════════════════════════════════════
         DOCUMENT VIEWPORT (Paper Background)
         ══════════════════════════════════════ */}
      <div className="authentic-cv-viewport" ref={viewportRef}>
        {isLoading && (
          <div className="authentic-cv-loading">
            <FiRefreshCw className="animate-spin authentic-cv-loading__spinner" size={28} />
            <p className="authentic-cv-loading__text">
              Đang tải tài liệu CV...
            </p>
          </div>
        )}

        {loadError && (
          <div className="authentic-cv-error-box">
            <FiAlertCircle size={22} className="text-secondary" />
            <p className="authentic-cv-error-text">{loadError}</p>
            <button onClick={() => setAttempt(value => value + 1)} className="authentic-cv-retry-btn">
              <FiRefreshCw size={14} /> Thử tải lại
            </button>
          </div>
        )}

        {!isLoading && !loadError && pdfDoc && (
          <>
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
              <AuthenticCvPage
                key={`page-${pageNum}`}
                pdfDoc={pdfDoc}
                pageNum={pageNum}
                scale={scale}
                noteGutter={noteGutter}
                annotations={annotations}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Individual Page Renderer:
 * Layer 1: Native Canvas Render + TextLayer.
 * Layer 2: Rough.js SVG annotations hugged tightly to text words.
 */
interface AuthenticCvPageProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNum: number;
  scale: number;
  noteGutter: number;
  annotations: CvAnnotation[];
}

const AuthenticCvPage: React.FC<AuthenticCvPageProps> = ({
  pdfDoc,
  pageNum,
  scale,
  noteGutter,
  annotations,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const noteRefs = useRef(new Map<number, HTMLDivElement>());
  const [noteHeights, setNoteHeights] = useState<Record<number, number>>({});

  const [matches, setMatches] = useState<MatchedAnnotation[]>([]);
  const [activeNote, setActiveNote] = useState<number | null>(null);
  const [pageDimensions, setPageDimensions] = useState<{ width: number; height: number }>({
    width: 744,
    height: 1052,
  });

  // Render Page Canvas & TextLayer
  useEffect(() => {
    let isCancelled = false;
    let renderTask: pdfjsLib.RenderTask | undefined;
    let textTask: pdfjsLib.TextLayer | undefined;

    pdfDoc.getPage(pageNum).then(async (page) => {
      if (isCancelled) return;

      const viewport = page.getViewport({ scale });
      // The standalone TextLayer needs the same CSS scale as the canvas.
      // PDF.js normally supplies this through its own .pdfViewer .page wrapper.
      containerRef.current?.style.setProperty("--total-scale-factor", String(viewport.scale * viewport.userUnit));
      setPageDimensions({ width: viewport.width, height: viewport.height });

      // 1. Render Canvas (Base Layer)
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          renderTask = page.render({ canvas, canvasContext: ctx, viewport });
          await renderTask.promise;
        }
      }

      if (isCancelled) return;

      // 2. Render TextLayer (for exact bounding boxes)
      const textLayerDiv = textLayerRef.current;
      if (textLayerDiv) {
        textLayerDiv.innerHTML = "";
        const textContent = await page.getTextContent();
        if (isCancelled) return;

        const textLayer = new pdfjsLib.TextLayer({
          textContentSource: textContent,
          container: textLayerDiv,
          viewport,
        });

        textTask = textLayer;
        await textLayer.render();

        if (isCancelled) return;

        if (containerRef.current) setMatches(matchCvAnnotations(textLayerDiv, containerRef.current, annotations));
      }
    }).catch(() => { /* Cancellation while loading another document is expected. */ });

    return () => {
      isCancelled = true;
      renderTask?.cancel();
      textTask?.cancel();
    };
  }, [pdfDoc, pageNum, scale, annotations]);

  // Draw Rough.js SVG annotations (Layer 2)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    // Clear previous drawings
    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }

    const rc = rough.svg(svg);

    matches.forEach(({ annotation, boxes }) => {
      const sentiment = annotation.sentiment || "bad";
      // Authentic academic ink colors: Green #2E7D32, Amber #8A6D1F, Red #D32F2F
      const strokeColor =
        sentiment === "good"
          ? "#2E7D32"
          : sentiment === "warning"
            ? "#8A6D1F"
            : "#D32F2F";

      const { shape: annType, seed } = cvInkStyle(annotation);

      boxes.forEach(({ x, y, width, height }) => {

      if (annType === "circle") {
        // Tight ellipse hugging the word with minimal padding
        const oval = rc.ellipse(
          x + width / 2,
          y + height / 2,
          Math.max(width + 6, 26),
          Math.max(height + 4, 18),
          {
            stroke: strokeColor,
            strokeWidth: 2.0,
            roughness: 1.3,
            bowing: 1.1,
            seed,
          }
        );
        svg.appendChild(oval);
      } else if (annType === "box") {
        svg.appendChild(rc.rectangle(x - 3, y - 2, width + 6, height + 5, {
          stroke: strokeColor, strokeWidth: 1.7, roughness: 1.2, seed,
        }));
      } else if (annType === "bracket") {
        svg.appendChild(rc.path(`M ${x - 3} ${y - 2} L ${x - 7} ${y - 2} L ${x - 7} ${y + height + 3} L ${x - 3} ${y + height + 3}`, {
          stroke: strokeColor, strokeWidth: 2, roughness: 1.2, seed,
        }));
      } else if (annType === "wavy_underline" || annType === "underline" || annType === "double_underline") {
        // Snug under the text baseline
        const lineY = y + height + 1;
        if (annType === "wavy_underline") {
          const step = 6;
          let d = `M ${x} ${lineY}`;
          let up = true;
          for (let curX = x + step; curX <= x + width; curX += step) {
            const curY = up ? lineY - 2.5 : lineY + 1;
            d += ` L ${curX} ${curY}`;
            up = !up;
          }
          d += ` L ${x + width} ${lineY}`;
          const path = rc.path(d, {
            stroke: strokeColor,
            strokeWidth: 1.8,
            roughness: 1.1,
            seed,
          });
          svg.appendChild(path);
        } else {
          const line = rc.line(x - 1, lineY, x + width + 1, lineY, {
            stroke: strokeColor,
            strokeWidth: 2.0,
            roughness: 1.2,
            seed,
          });
          svg.appendChild(line);
          if (annType === "double_underline") svg.appendChild(rc.line(x, lineY + 4, x + width, lineY + 4, {
            stroke: strokeColor, strokeWidth: 1.3, roughness: 1.1, seed: seed + 1,
          }));
        }
      } else if (annType === "strikethrough") {
        // Center strikethrough line
        const midY = y + height / 2;
        const line = rc.line(x - 2, midY, x + width + 2, midY, {
          stroke: strokeColor,
          strokeWidth: 2.0,
          roughness: 1.3,
          seed,
        });
        svg.appendChild(line);
      } else if (annType === "checkmark") {
        const markX = x + width + 3;
        const markY = y + 2;
        const l1 = rc.line(markX, markY + 6, markX + 4, markY + 11, {
          stroke: strokeColor,
          strokeWidth: 2.2, seed,
        });
        const l2 = rc.line(markX + 4, markY + 11, markX + 12, markY + 2, {
          stroke: strokeColor,
          strokeWidth: 2.2, seed: seed + 1,
        });
        svg.appendChild(l1);
        svg.appendChild(l2);
      }
      });
    });
  }, [matches, pageDimensions]);

  const commented = matches.flatMap(({ annotation, boxes }, index) =>
    (annotation.comment || annotation.replacementText || annotation.replacement_text) && boxes[0]
      ? [{ annotation, anchor: boxes[0], index }]
      : []
  );
  useLayoutEffect(() => {
    if (!noteGutter) return;
    const measure = () => {
      const heights: Record<number, number> = {};
      noteRefs.current.forEach((element, index) => {
        heights[index] = element.getBoundingClientRect().height;
      });
      setNoteHeights(previous =>
        Object.keys(previous).length === Object.keys(heights).length &&
        Object.entries(heights).every(([index, height]) => previous[Number(index)] === height)
          ? previous : heights);
    };
    // Include titles, wrapped comments, suggestions and padding in the spacing.
    measure();
    const observer = new ResizeObserver(measure);
    noteRefs.current.forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [matches, noteGutter]);

  const noteLayout = [...commented].sort((a, b) => a.anchor.y - b.anchor.y).reduce<{
    notes: Array<(typeof commented)[number] & { top: number }>;
    bottom: number;
  }>((layout, note) => {
    const top = Math.max(12, note.anchor.y - 8, layout.bottom);
    return { notes: [...layout.notes, { ...note, top }], bottom: top + (noteHeights[note.index] || 0) + 10 };
  }, { notes: [], bottom: 12 });
  const placedNotes = noteLayout.notes;
  const groupHeight = noteGutter ? Math.max(pageDimensions.height, noteLayout.bottom) : pageDimensions.height;

  return (
    <div className={`authentic-cv-page-group${noteGutter ? " authentic-cv-page-group--with-notes" : ""}`}
      style={{ width: pageDimensions.width + noteGutter, minHeight: groupHeight }}>
      <div ref={containerRef} className="authentic-cv-page-container" style={{ width: pageDimensions.width, height: pageDimensions.height }}>
        <canvas ref={canvasRef} className="authentic-cv-page-canvas" />
        <div ref={textLayerRef} className="textLayer" />
        <svg ref={svgRef} className="authentic-cv-pen-svg"
          viewBox={`0 0 ${pageDimensions.width} ${pageDimensions.height}`}
          style={{ width: pageDimensions.width, height: pageDimensions.height }} />
      </div>
      {noteGutter > 0 && <svg className="authentic-cv-note-leaders" width={pageDimensions.width + noteGutter} height={groupHeight} aria-hidden="true">
        {placedNotes.map(({ annotation, anchor, index, top }) =>
          <path key={index} d={`M ${Math.min(anchor.x + anchor.width + 3, pageDimensions.width)} ${anchor.y + anchor.height / 2} Q ${pageDimensions.width + 6} ${anchor.y + anchor.height / 2} ${pageDimensions.width + 12} ${top + 14}`}
            stroke={annotation.sentiment === "good" ? "#2e7d32" : annotation.sentiment === "warning" ? "#8a6d1f" : "#b23a2e"} />
        )}
      </svg>}
      {noteGutter > 0 ? placedNotes.map(({ annotation, index, top }) => (
        <div key={index} ref={element => {
          if (element) noteRefs.current.set(index, element);
          else noteRefs.current.delete(index);
        }} className={`authentic-cv-ink-note authentic-cv-ink-note--${annotation.sentiment || "bad"}`}
          style={{ left: pageDimensions.width + 12, top }}>
          <strong>{annotation.targetPhrase || annotation.target_phrase}</strong>
          {annotation.comment && <span>{annotation.comment}</span>}
          {(annotation.replacementText || annotation.replacement_text) && <em>Gợi ý: {annotation.replacementText || annotation.replacement_text}</em>}
        </div>
      )) : commented.map(({ annotation, anchor, index }) => (
        <React.Fragment key={index}>
          <button type="button" className={`authentic-cv-note-pin authentic-cv-note-pin--${annotation.sentiment || "bad"}`}
            style={{ left: Math.min(anchor.x + anchor.width + 3, pageDimensions.width - 22), top: Math.max(0, anchor.y - 3) }}
            aria-label={`Xem nhận xét: ${annotation.comment || annotation.replacementText || annotation.replacement_text}`}
            aria-expanded={activeNote === index}
            onClick={() => setActiveNote(activeNote === index ? null : index)}>{index + 1}</button>
          {activeNote === index && <div className={`authentic-cv-ink-note authentic-cv-ink-note--popover authentic-cv-ink-note--${annotation.sentiment || "bad"}`}
            style={{ left: Math.max(8, Math.min(anchor.x, pageDimensions.width - 268)), top: Math.max(8, Math.min(anchor.y + 24, pageDimensions.height - 100)) }}>
            <button type="button" className="authentic-cv-ink-note__close" onClick={() => setActiveNote(null)} aria-label="Đóng nhận xét">×</button>
            <strong>{annotation.targetPhrase || annotation.target_phrase}</strong>
            {annotation.comment && <span>{annotation.comment}</span>}
            {(annotation.replacementText || annotation.replacement_text) && <em>Gợi ý: {annotation.replacementText || annotation.replacement_text}</em>}
          </div>}
        </React.Fragment>
      ))}
    </div>
  );
};
