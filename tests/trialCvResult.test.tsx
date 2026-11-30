import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import TrialCvResultPage from "../src/pages/home/TrialCvResultPage";

const mocks = vi.hoisted(() => ({ result: vi.fn(), bootstrap: vi.fn(), download: vi.fn(), store: vi.fn() }));
vi.mock("../src/services/trialService", () => ({ trialService: { bootstrap: mocks.bootstrap, cvResult: mocks.result, storeCv: mocks.store } }));
vi.mock("../src/components/rubrics/AuthenticCvDocumentViewer", () => ({ AuthenticCvDocumentViewer: ({ fileUrl }: { fileUrl: string }) => <div data-testid="original-pdf">{fileUrl}</div> }));
vi.mock("../src/components/rubrics/cvEvaluationPdfExport", () => ({ downloadEvaluatedCvPdf: mocks.download }));
vi.mock("../src/components/rubrics/RoughAnnotations", () => ({ RoughScoreCircle: () => null }));
vi.mock("../src/components/trial/TrialUpgradeModal", () => ({ default: () => null }));

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  mocks.bootstrap.mockResolvedValue(undefined);
  mocks.store.mockResolvedValue(true);
  mocks.result.mockResolvedValue({ id: "report-42", fileName: "candidate.pdf", targetRole: "Java Developer", createdAt: "30 Nov 2026",
    totalScore: 75, hardSkillScore: 80, experienceScore: 65, atsScore: 90, verdict: "Cần cải thiện", verdictNote: "Bổ sung số liệu dự án.",
    fileUrl: "/trials/cv/report-42/document", annotations: [], cvStructured: null,
    rubrics: [{ name: "Kinh nghiệm thực tế", score: 15, maxScore: 20, feedback: "Nêu rõ kết quả công việc." }] });
});

it("renders the complete shared review and exports using guest document access", async () => {
  render(<MemoryRouter initialEntries={["/try-cv/result/report-42"]}><Routes>
    <Route path="/try-cv/result/:id" element={<TrialCvResultPage />} />
  </Routes></MemoryRouter>);
  expect(await screen.findByText("Kinh nghiệm thực tế")).toBeTruthy();
  expect(screen.getByText("Nêu rõ kết quả công việc.")).toBeTruthy();
  expect(screen.getByTestId("original-pdf").textContent).toBe("/trials/cv/report-42/document");
  expect(screen.queryByText("Quét CV khác")).toBeNull();
  expect(screen.getByRole("link", { name: "Đăng ký để tiếp tục" }).getAttribute("href")).toBe("/register");
  fireEvent.click(screen.getByRole("button", { name: "Xuất bản đánh giá (PDF)" }));
  await waitFor(() => expect(mocks.download).toHaveBeenCalledWith("report-42", "candidate.pdf", [], null, expect.any(Object), "trial"));
  fireEvent.click(screen.getByRole("button", { name: "Lưu CV lên đám mây" }));
  await screen.findByRole("button", { name: "Đã lưu CV lên đám mây" });
  expect(mocks.store).toHaveBeenCalledWith("report-42");
});
