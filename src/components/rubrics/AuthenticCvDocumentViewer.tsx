import React, { useState, useEffect, useRef } from "react";
import * as pdfjsLib from "pdfjs-dist";
import "pdfjs-dist/web/pdf_viewer.css";
import "./AuthenticCvDocumentViewer.css";
import rough from "roughjs";
import type { CvAnnotation } from "../../services/cvEvaluationService";
import {
  FiZoomIn,
  FiZoomOut,
  FiRotateCcw,
  FiFileText,
  FiUploadCloud,
  FiDownload,
  FiLayers,
} from "react-icons/fi";

// Configure pdfjs worker URL
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
}

export interface AuthenticCvDocumentViewerProps {
  /** Hosted URL from Cloudinary (or blob URL) */
  fileUrl?: string;
  /** File name for display / downloading */
  fileName?: string;
  /** AI annotations with target phrases and sentiments */
  annotations?: CvAnnotation[];
  /** Callback if user wants to switch back to structured text view */
  onSwitchToStructured?: () => void;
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
 * Authentic CV Document Viewer with Two-Layer Presentation:
 * Layer 1 (Base): 100% Original PDF Document layout rendered via PDF.js.
 * Layer 2 (Overlay): Rough.js hand-drawn ink annotations (green, red, yellow) mapped on top.
 */
export const AuthenticCvDocumentViewer: React.FC<AuthenticCvDocumentViewerProps> = ({
  fileUrl,
  fileName = "candidate_cv.pdf",
  annotations = [],
  onSwitchToStructured,
}) => {
  const [activeUrl, setActiveUrl] = useState<string | undefined>(fileUrl);
  const [numPages, setNumPages] = useState<number>(0);
  const [scale, setScale] = useState<number>(1.25);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync prop changes
  useEffect(() => {
    if (fileUrl) {
      setActiveUrl(fileUrl);
    }
  }, [fileUrl]);

  // Load PDF Document
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);

  useEffect(() => {
    if (!activeUrl) {
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    setIsLoading(true);
    setLoadError("");

    const loadingTask = pdfjsLib.getDocument({
      url: activeUrl,
      cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/cmaps/`,
      cMapPacked: true,
    });

    loadingTask.promise
      .then((doc) => {
        if (!isCancelled) {
          setPdfDoc(doc);
          setNumPages(doc.numPages);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error("PDF load error:", err);
        if (!isCancelled) {
          setLoadError(
            "Không thể tải trực tiếp file PDF từ Cloudinary. Bạn có thể chọn file trực tiếp từ máy để xem bản có lớp vẽ."
          );
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      try {
        loadingTask.destroy();
      } catch (ignored) {}
    };
  }, [activeUrl]);

  // Zoom helpers
  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.2, 2.5));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.2, 0.7));
  const handleZoomReset = () => setScale(1.25);

  // Allow uploading / selecting a local PDF file if remote url is missing or blocked by CORS
  const handleLocalFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const localUrl = URL.createObjectURL(file);
      setActiveUrl(localUrl);
    }
  };

  // If no fileUrl at all, show friendly fallback
  if (!activeUrl && !isLoading) {
    return (
      <div className="authentic-cv-empty">
        <FiFileText size={48} className="authentic-cv-empty__icon" />
        <h3 className="authentic-cv-empty__title">Xem CV Nguyên Bản Với Lớp Vẽ AI</h3>
        <p className="authentic-cv-empty__desc">
          Bản đánh giá này chưa lưu kèm URL PDF nguyên bản từ Cloudinary. Bạn có thể chọn
          file PDF từ máy tính để hiển thị giao diện 2 lớp với chú thích bút vẽ trực tiếp.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="authentic-cv-empty__upload-btn"
          >
            <FiUploadCloud size={18} /> Chọn file PDF từ máy
          </button>
          {onSwitchToStructured && (
            <button
              onClick={onSwitchToStructured}
              className="authentic-cv-toolbar__btn"
              style={{ padding: "0.65rem 1.25rem" }}
            >
              <FiLayers size={18} /> Xem bản văn bản phân tích
            </button>
          )}
        </div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleLocalFileSelect}
          accept=".pdf"
          style={{ display: "none" }}
        />
      </div>
    );
  }

  return (
    <div className="authentic-cv-viewer">
      {/* ══════════════════════════════════════
         TOOLBAR
         ══════════════════════════════════════ */}
      <div className="authentic-cv-toolbar">
        <div className="authentic-cv-toolbar__left">
          <span style={{ fontWeight: 600, fontSize: "0.875rem", color: "#f9fafb" }}>
            {fileName}
          </span>
          {numPages > 0 && (
            <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
              ({numPages} trang)
            </span>
          )}
        </div>

        <div className="authentic-cv-toolbar__center">
          <button
            onClick={handleZoomOut}
            className="authentic-cv-toolbar__btn"
            title="Thu nhỏ"
          >
            <FiZoomOut size={15} />
          </button>
          <span className="authentic-cv-toolbar__zoom-text">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className="authentic-cv-toolbar__btn"
            title="Phóng to"
          >
            <FiZoomIn size={15} />
          </button>
          <button
            onClick={handleZoomReset}
            className="authentic-cv-toolbar__btn"
            title="Mặc định 100%"
          >
            <FiRotateCcw size={14} />
          </button>
        </div>

        <div className="authentic-cv-toolbar__right">
          {onSwitchToStructured && (
            <button
              onClick={onSwitchToStructured}
              className="authentic-cv-toolbar__btn"
              title="Chuyển sang bản tóm tắt văn bản"
            >
              <FiLayers size={14} /> Bản tóm tắt
            </button>
          )}
          {activeUrl && (
            <a
              href={activeUrl}
              download={fileName}
              target="_blank"
              rel="noreferrer"
              className="authentic-cv-toolbar__btn"
              title="Tải file CV gốc"
            >
              <FiDownload size={14} /> Tải file
            </a>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════
         LEGEND (Green / Red / Yellow)
         ══════════════════════════════════════ */}
      <div className="authentic-cv-legend">
        <span className="authentic-cv-legend__title">Lớp bút vẽ AI:</span>
        <div className="authentic-cv-legend__pill authentic-cv-legend__pill--good">
          <span className="authentic-cv-legend__dot" />
          <span>🟢 Điểm sáng / Nổi bật</span>
        </div>
        <div className="authentic-cv-legend__pill authentic-cv-legend__pill--bad">
          <span className="authentic-cv-legend__dot" />
          <span>🔴 Cần sửa / Lỗi dùng từ</span>
        </div>
        <div className="authentic-cv-legend__pill authentic-cv-legend__pill--warning">
          <span className="authentic-cv-legend__dot" />
          <span>🟡 Thiếu số đo / Cần bổ sung</span>
        </div>
      </div>

      {/* ══════════════════════════════════════
         DOCUMENT VIEWPORT
         ══════════════════════════════════════ */}
      <div className="authentic-cv-viewport">
        {isLoading && (
          <div className="authentic-cv-loading">
            <div className="animate-spin" style={{ width: 32, height: 32, border: "3px solid #6366f1", borderTopColor: "transparent", borderRadius: "50%" }} />
            <p>Đang tải tài liệu PDF gốc từ máy chủ...</p>
          </div>
        )}

        {loadError && (
          <div className="authentic-cv-empty" style={{ background: "transparent" }}>
            <p style={{ color: "#f87171", marginBottom: "1rem" }}>{loadError}</p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="authentic-cv-empty__upload-btn"
            >
              <FiUploadCloud size={16} /> Chọn lại file PDF từ máy
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleLocalFileSelect}
              accept=".pdf"
              style={{ display: "none" }}
            />
          </div>
        )}

        {!isLoading && !loadError && pdfDoc && (
          <>
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
              <AuthenticCvPage
                key={`page-${pageNum}-${scale}`}
                pdfDoc={pdfDoc}
                pageNum={pageNum}
                scale={scale}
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
 * Layer 1: Canvas render of the page + TextLayer.
 * Layer 2: Rough.js SVG pen overlay matching exact word bounding boxes.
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
    width: 600,
    height: 850,
  });

  // Render Page Canvas & TextLayer
  useEffect(() => {
    let isCancelled = false;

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
          await page.render({ canvas, canvasContext: ctx, viewport } as any).promise;
        }
      }

      if (isCancelled) return;

      // 2. Render TextLayer (for selectable text & exact bounding boxes)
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

        await textLayer.render();

        if (isCancelled) return;

        // 3. Find target phrases and match bounding boxes
        const pageMatches: PageMatch[] = [];
        const spans = Array.from(textLayerDiv.querySelectorAll("span"));
        const fullSpansText = spans.map((s) => s.textContent || "").join(" ");
        const normFullPageText = normalizeText(fullSpansText);

        const containerRect = containerRef.current?.getBoundingClientRect();

        annotations.forEach((ann) => {
          const phrase = (ann.targetPhrase || ann.target_phrase || "").trim();
          if (!phrase || phrase.length < 3) return;

          const normPhrase = normalizeText(phrase);
          if (!normFullPageText.includes(normPhrase)) {
            // Check if any significant word of the phrase exists
            const words = normPhrase.split(/\s+/).filter((w) => w.length >= 4);
            const foundWord = words.find((w) => normFullPageText.includes(w));
            if (!foundWord) return;
          }

          // Search across spans
          let matchedSpan: HTMLSpanElement | null = null;

          // Pass 1: exact or normalized match inside single span
          for (const s of spans) {
            const spanNorm = normalizeText(s.textContent || "");
            if (spanNorm.includes(normPhrase)) {
              matchedSpan = s;
              break;
            }
          }

          // Pass 2: token match inside single span
          if (!matchedSpan) {
            const firstToken = normPhrase.split(/\s+/)[0];
            if (firstToken && firstToken.length >= 4) {
              for (const s of spans) {
                const spanNorm = normalizeText(s.textContent || "");
                if (spanNorm.includes(firstToken)) {
                  matchedSpan = s;
                  break;
                }
              }
            }
          }

          if (matchedSpan && containerRect) {
            const spanRect = matchedSpan.getBoundingClientRect();
            const relX = spanRect.left - containerRect.left;
            const relY = spanRect.top - containerRect.top;

            pageMatches.push({
              annotation: ann,
              box: {
                x: Math.max(0, relX),
                y: Math.max(0, relY),
                width: Math.max(spanRect.width, 30),
                height: Math.max(spanRect.height, 16),
              },
            });
          }
        });

        setMatches(pageMatches);
      }
    });

    return () => {
      isCancelled = true;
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
      const strokeColor =
        sentiment === "good"
          ? "#16A34A"
          : sentiment === "warning"
          ? "#D97706"
          : "#B23A2E";

      let annType = annotation.annotationType || annotation.annotation_type || "random";
      if (annotation.replacementText || annotation.replacement_text) {
        annType = "strikethrough";
      }

      if (annType === "random") {
        const seedStr = annotation.targetPhrase || String(box.x);
        const hash = seedStr.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
        annType = hash % 2 === 0 ? "circle" : "wavy_underline";
      }

      const { x, y, width, height } = box;

      if (annType === "circle") {
        const oval = rc.ellipse(
          x + width / 2,
          y + height / 2,
          Math.max(width + 12, 34),
          Math.max(height + 8, 22),
          {
            stroke: strokeColor,
            strokeWidth: 2.2,
            roughness: 1.8,
            bowing: 1.5,
          }
        );
        svg.appendChild(oval);
      } else if (annType === "wavy_underline" || annType === "underline") {
        const lineY = y + height + 2;
        if (annType === "wavy_underline") {
          const step = 8;
          let d = `M ${x} ${lineY}`;
          let up = true;
          for (let curX = x + step; curX <= x + width; curX += step) {
            const curY = up ? lineY - 3 : lineY + 1;
            d += ` L ${curX} ${curY}`;
            up = !up;
          }
          d += ` L ${x + width} ${lineY}`;
          const path = rc.path(d, {
            stroke: strokeColor,
            strokeWidth: 2.0,
            roughness: 1.3,
          });
          svg.appendChild(path);
        } else {
          const line = rc.line(x - 2, lineY, x + width + 2, lineY, {
            stroke: strokeColor,
            strokeWidth: 2.2,
            roughness: 1.5,
          });
          svg.appendChild(line);
        }
      } else if (annType === "strikethrough") {
        const midY = y + height / 2;
        const line = rc.line(x - 3, midY + 1, x + width + 4, midY - 1, {
          stroke: strokeColor,
          strokeWidth: 2.4,
          roughness: 1.7,
        });
        svg.appendChild(line);
      } else if (annType === "checkmark") {
        const markX = x + width + 4;
        const markY = y + 4;
        const l1 = rc.line(markX, markY + 8, markX + 5, markY + 13, {
          stroke: strokeColor,
          strokeWidth: 2.5,
        });
        const l2 = rc.line(markX + 5, markY + 13, markX + 15, markY + 2, {
          stroke: strokeColor,
          strokeWidth: 2.5,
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

      {/* Layer 2: Interactive Comment Callouts */}
      <div className="authentic-cv-comments-layer">
        {matches.map(({ annotation, box }, idx) => {
          const comment = annotation.comment;
          const repl = annotation.replacementText || annotation.replacement_text;
          if (!comment && !repl) return null;

          const sentiment = annotation.sentiment || "bad";
          // Position margin note slightly above or to the right of the phrase
          const bubbleX = Math.min(box.x + box.width + 10, pageDimensions.width - 240);
          const bubbleY = Math.max(box.y - 12, 10);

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
              {comment && (
                <span>
                  <span className="authentic-callout-dash">✍️ </span>
                  {comment}
                </span>
              )}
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
