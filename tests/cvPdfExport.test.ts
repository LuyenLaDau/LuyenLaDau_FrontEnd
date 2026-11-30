import { beforeEach, afterEach, expect, it, vi } from "vitest";
import type { CvAnnotation, CvStructuredData } from "../src/services/cvEvaluationService";

const mocks = vi.hoisted(() => ({
  drawImage: vi.fn(), addPage: vi.fn(), save: vi.fn(), download: vi.fn(), click: vi.fn(), match: vi.fn(),
}));
vi.mock("../src/services/cvEvaluationService", () => ({ cvEvaluationService: { downloadOriginal: mocks.download } }));
vi.mock("../src/components/rubrics/cvAnnotationMatching", () => ({ matchCvAnnotations: mocks.match }));
vi.mock("roughjs", () => ({ default: { canvas: () => ({ line: vi.fn(), ellipse: vi.fn(), rectangle: vi.fn(), path: vi.fn() }) } }));
vi.mock("pdf-lib", () => ({ PDFDocument: { create: async () => ({ embedPng: async () => ({}), addPage: mocks.addPage, save: mocks.save }) } }));
vi.mock("pdfjs-dist", () => ({
  GlobalWorkerOptions: {},
  TextLayer: class { render() { return Promise.resolve(); } },
  getDocument: () => ({ promise: Promise.resolve({ numPages: 2, getPage: async () => ({
    getViewport: () => ({ width: 1190, height: 1684 }), render: () => ({ promise: Promise.resolve() }), getTextContent: async () => ({}),
  }) }), destroy: async () => {} }),
}));
import { downloadEvaluatedCvPdf } from "../src/components/rubrics/cvEvaluationPdfExport";

beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers();
  mocks.download.mockResolvedValue({ arrayBuffer: async () => new ArrayBuffer(1) });
  mocks.addPage.mockImplementation(() => ({ drawImage: vi.fn(), getWidth: () => 595, getHeight: () => 842 }));
  mocks.save.mockResolvedValue(new Uint8Array([1]));
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(mocks.click);
  vi.stubGlobal("URL", { createObjectURL: () => "blob:export", revokeObjectURL: vi.fn() });
  Object.defineProperty(document, "fonts", { configurable: true, value: { load: async () => [] } });
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AA==");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    measureText: (text: string) => ({ width: text.length * 10 }), fillRect: vi.fn(), fillText: vi.fn(),
    drawImage: mocks.drawImage, beginPath: vi.fn(), moveTo: vi.fn(), quadraticCurveTo: vi.fn(), stroke: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it("keeps each source CV page once and puts overflowing and unmatched notes in the same PDF", async () => {
  const annotations: CvAnnotation[] = [{ targetPhrase: "Java", comment: "Long comment ".repeat(300) }, { targetPhrase: "Missing", comment: "Unmatched feedback" }];
  mocks.match.mockReturnValue([{ annotation: annotations[0], index: 0, boxes: [{ x: 10, y: 40, width: 50, height: 20 }] }]);
  await downloadEvaluatedCvPdf("cv-1", "cv.pdf", annotations);
  expect(mocks.drawImage).toHaveBeenCalledTimes(2);
  expect(mocks.addPage.mock.calls.length).toBeGreaterThan(2);
  expect(mocks.save).toHaveBeenCalledTimes(1);
  expect(mocks.click).toHaveBeenCalledTimes(1);
});

it("coalesces simultaneous download actions for the same CV into one file", async () => {
  mocks.match.mockReturnValue([]);
  await Promise.all([downloadEvaluatedCvPdf("same-cv", "cv.pdf", []), downloadEvaluatedCvPdf("same-cv", "cv.pdf", [])]);
  expect(mocks.download).toHaveBeenCalledTimes(1);
  expect(mocks.save).toHaveBeenCalledTimes(1);
  expect(mocks.click).toHaveBeenCalledTimes(1);
});

it("does not repeat a structured DOCX page for overflowing notes", async () => {
  await downloadEvaluatedCvPdf("docx-cv", "cv.docx", [{ targetPhrase: "Java", comment: "Long comment ".repeat(300) },
    { targetPhrase: "Missing", comment: "Unmatched note" }], { summary_text: "Java Developer" } as CvStructuredData);
  expect(mocks.drawImage).toHaveBeenCalledTimes(1);
  expect(mocks.addPage.mock.calls.length).toBeGreaterThan(1);
  expect(mocks.click).toHaveBeenCalledTimes(1);
});

it("allows retrying an export after the original document could not be downloaded", async () => {
  mocks.download.mockRejectedValueOnce(new Error("offline"));
  mocks.match.mockReturnValue([]);
  await expect(downloadEvaluatedCvPdf("retry-cv", "cv.pdf", [])).rejects.toThrow("offline");
  await downloadEvaluatedCvPdf("retry-cv", "cv.pdf", []);
  expect(mocks.click).toHaveBeenCalledTimes(1);
});
