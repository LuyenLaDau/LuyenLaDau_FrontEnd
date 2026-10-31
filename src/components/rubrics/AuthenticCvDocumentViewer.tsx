import React, { useState, useEffect, useRef } from "react";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import apiClient from "../../api/apiClient";
import "pdfjs-dist/web/pdf_viewer.css";
import "./AuthenticCvDocumentViewer.css";
import rough from "roughjs";
import type { CvAnnotation } from "../../services/cvEvaluationService";
import {
  FiFileText,
  FiDownload,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

// Fixed scale locked at 125% for optimal legibility and tight rough.js drawing
const FIXED_SCALE = 1.25;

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

interface BoundingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PageMatch {
  annotation: CvAnnotation;
  box: BoundingRect;
}

/**
 * Normalizes string for fuzzy/diacritic-insensitive matching.
 */
function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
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
}) => {
  const [attempt, setAttempt] = useState(0);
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
      if (!/^\/evaluations\/cv\/[0-9a-f-]+\/document$/i.test(fileUrl)) throw new Error("Unsupported document URL");
      const response = await apiClient.get<Blob>(fileUrl, { responseType: "blob", signal: controller.signal });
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
          {activeUrl && (
            <a
              href={activeUrl}
              download={fileName}
              target="_blank"
              rel="noreferrer"
              className="authentic-cv-toolbar__btn"
              title="Tải file CV gốc"
            >
              <FiDownload size={14} /> Tải CV gốc
            </a>
          )}
        </div>
      </div>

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
      <div className="authentic-cv-viewport">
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
                scale={FIXED_SCALE}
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
  annotations: CvAnnotation[];
}

const AuthenticCvPage: React.FC<AuthenticCvPageProps> = ({
  pdfDoc,
  pageNum,
  scale,
  annotations,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [matches, setMatches] = useState<PageMatch[]>([]);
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

        // 3. Multi-span precision matching algorithm
        const pageMatches: PageMatch[] = [];
        const spans = Array.from(textLayerDiv.querySelectorAll("span"));
        if (!spans.length) return;

        // Construct continuous string map with span ranges
        let fullPageText = "";
        const spanRanges: Array<{ span: HTMLSpanElement; start: number; end: number; text: string }> = [];

        spans.forEach((s) => {
          const t = s.textContent || "";
          const start = fullPageText.length;
          fullPageText += t;
          const end = fullPageText.length;
          spanRanges.push({ span: s, start, end, text: t });
        });

        const normFullPageText = normalizeText(fullPageText);
        const containerRect = containerRef.current?.getBoundingClientRect();
        if (!containerRect) return;

        annotations.forEach((ann) => {
          const phrase = (ann.targetPhrase || ann.target_phrase || "").trim();
          if (!phrase || phrase.length < 2) return;

          const normPhrase = normalizeText(phrase);
          const matchIdx = normFullPageText.indexOf(normPhrase);

          // Pass 1: Multi-span continuous range match
          if (matchIdx !== -1) {
            const targetStart = matchIdx;
            const targetEnd = matchIdx + normPhrase.length;

            const overlappingSpans: HTMLSpanElement[] = [];
            spanRanges.forEach((sr) => {
              if (Math.max(sr.start, targetStart) < Math.min(sr.end, targetEnd)) {
                overlappingSpans.push(sr.span);
              }
            });

            if (overlappingSpans.length > 0) {
              let minLeft = Infinity;
              let minTop = Infinity;
              let maxRight = -Infinity;
              let maxBottom = -Infinity;

              overlappingSpans.forEach((s) => {
                const r = s.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) {
                  minLeft = Math.min(minLeft, r.left);
                  minTop = Math.min(minTop, r.top);
                  maxRight = Math.max(maxRight, r.right);
                  maxBottom = Math.max(maxBottom, r.bottom);
                }
              });

              if (minLeft < Infinity && maxRight > -Infinity) {
                const relX = minLeft - containerRect.left;
                const relY = minTop - containerRect.top;
                const width = maxRight - minLeft;
                const height = maxBottom - minTop;

                pageMatches.push({
                  annotation: ann,
                  box: {
                    x: Math.max(0, relX),
                    y: Math.max(0, relY),
                    width: Math.max(width, 24),
                    height: Math.max(height, 16),
                  },
                });
                return;
              }
            }
          }

          // Pass 2: Single-span exact or token match fallback
          for (const s of spans) {
            const sNorm = normalizeText(s.textContent || "");
            if (sNorm.includes(normPhrase)) {
              const spanRect = s.getBoundingClientRect();
              if (spanRect.width > 0 && spanRect.height > 0) {
                const relX = spanRect.left - containerRect.left;
                const relY = spanRect.top - containerRect.top;
                pageMatches.push({
                  annotation: ann,
                  box: {
                    x: Math.max(0, relX),
                    y: Math.max(0, relY),
                    width: Math.max(spanRect.width, 24),
                    height: Math.max(spanRect.height, 16),
                  },
                });
                break;
              }
            }
          }
        });

        setMatches(pageMatches);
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
    if (!svg || !matches.length) return;

    // Clear previous drawings
    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }

    const rc = rough.svg(svg);

    matches.forEach(({ annotation, box }) => {
      const sentiment = annotation.sentiment || "bad";
      // Authentic academic ink colors: Green #2E7D32, Amber #8A6D1F, Red #D32F2F
      const strokeColor =
        sentiment === "good"
          ? "#2E7D32"
          : sentiment === "warning"
            ? "#8A6D1F"
            : "#D32F2F";

      let annType: string = annotation.annotationType || annotation.annotation_type || "wavy_underline";
      if (annotation.replacementText || annotation.replacement_text) {
        annType = "strikethrough";
      }

      const { x, y, width, height } = box;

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
          }
        );
        svg.appendChild(oval);
      } else if (annType === "wavy_underline" || annType === "underline") {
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
          });
          svg.appendChild(path);
        } else {
          const line = rc.line(x - 1, lineY, x + width + 1, lineY, {
            stroke: strokeColor,
            strokeWidth: 2.0,
            roughness: 1.2,
          });
          svg.appendChild(line);
        }
      } else if (annType === "strikethrough") {
        // Center strikethrough line
        const midY = y + height / 2;
        const line = rc.line(x - 2, midY, x + width + 2, midY, {
          stroke: strokeColor,
          strokeWidth: 2.0,
          roughness: 1.3,
        });
        svg.appendChild(line);
      } else if (annType === "checkmark") {
        const markX = x + width + 3;
        const markY = y + 2;
        const l1 = rc.line(markX, markY + 6, markX + 4, markY + 11, {
          stroke: strokeColor,
          strokeWidth: 2.2,
        });
        const l2 = rc.line(markX + 4, markY + 11, markX + 12, markY + 2, {
          stroke: strokeColor,
          strokeWidth: 2.2,
        });
        svg.appendChild(l1);
        svg.appendChild(l2);
      }
    });
  }, [matches, pageDimensions]);

  return (
    <div
      ref={containerRef}
      className="authentic-cv-page-container"
      style={{
        width: pageDimensions.width,
        height: pageDimensions.height,
      }}
    >
      {/* Layer 1: Native Canvas Render */}
      <canvas ref={canvasRef} className="authentic-cv-page-canvas" />

      {/* Layer 1: PDF.js Text Layer (Selectable text) */}
      <div ref={textLayerRef} className="textLayer" />

      {/* Layer 2: Pen Annotation Layer (Rough.js SVG) */}
      <svg
        ref={svgRef}
        className="authentic-cv-pen-svg"
        viewBox={`0 0 ${pageDimensions.width} ${pageDimensions.height}`}
        style={{
          width: pageDimensions.width,
          height: pageDimensions.height,
        }}
      />

      {/* Layer 2: Natural Teacher Notes (Clean Margin Post-its) */}
      <div className="authentic-cv-comments-layer">
        {matches.map(({ annotation, box }, idx) => {
          const comment = annotation.comment;
          const repl = annotation.replacementText || annotation.replacement_text;
          if (!comment && !repl) return null;

          const sentiment = annotation.sentiment || "bad";
          const bubbleX = Math.min(box.x + box.width + 10, pageDimensions.width - 240);
          const bubbleY = Math.max(box.y - 10, 8);

          return (
            <div
              key={`comment-${idx}`}
              className={`authentic-callout-bubble authentic-callout-bubble--${sentiment}`}
              style={{
                left: `${bubbleX}px`,
                top: `${bubbleY}px`,
              }}
              title={comment || repl}
            >
              {comment && <span className="authentic-callout-text">{comment}</span>}
              {repl && (
                <span className="authentic-callout-replacement">
                  Gợi ý: "{repl}"
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
