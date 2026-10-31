import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import TrialCVPage from "../src/pages/home/TrialCVPage";
import { getAuthReturnPath } from "../src/utils/authRedirect";

const mocks = vi.hoisted(() => ({ auth: { isAuthenticated: false, isLoading: false }, rate: vi.fn(), save: vi.fn(), load: vi.fn(), remove: vi.fn() }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("../src/services/cvEvaluationService", () => ({ cvEvaluationService: { rateCv: mocks.rate } }));
vi.mock("../src/utils/cvDraftStore", () => ({ saveCvDraft: mocks.save, loadCvDraft: mocks.load, deleteCvDraft: mocks.remove }));
function Destination() { const location = useLocation(); return <output>{location.pathname} {JSON.stringify(location.state)}</output>; }
function open(path = "/try-cv") {
  return render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/try-cv" element={<TrialCVPage />} />
    <Route path="/login" element={<Destination />} /><Route path="/rubrics/review/:id" element={<Destination />} /></Routes></MemoryRouter>);
}
function select(file = new File(["CV content"], "candidate.pdf", { type: "application/pdf" })) {
  fireEvent.change(screen.getByLabelText("Tệp CV"), { target: { files: [file] } });
  fireEvent.change(screen.getByLabelText(/Vị trí ứng tuyển/), { target: { value: " Backend Developer " } });
  fireEvent.change(screen.getByLabelText(/Mô tả công việc/), { target: { value: " Java and SQL " } });
  return file;
}
beforeEach(() => {
  mocks.auth.isAuthenticated = false;
  mocks.rate.mockReset(); mocks.save.mockReset().mockResolvedValue("draft-42"); mocks.load.mockReset().mockResolvedValue(null); mocks.remove.mockReset().mockResolvedValue(undefined);
});
it("preserves the selected CV and context before asking the guest to sign in", async () => {
  open(); const file = select();
  fireEvent.click(screen.getByRole("button", { name: "Đăng nhập để đánh giá CV" }));
  await screen.findByText(/\/login.*draft-42/);
  expect(mocks.save).toHaveBeenCalledWith({ file, targetRole: " Backend Developer ", jobDescription: " Java and SQL " }, undefined);
  expect(mocks.rate).not.toHaveBeenCalled();
});
it("keeps a failed upload available and reuses its request ID on retry", async () => {
  mocks.auth.isAuthenticated = true;
  mocks.rate.mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValueOnce({ id: "report-42" });
  open(); const file = select();
  fireEvent.click(screen.getByRole("button", { name: "Đánh giá CV", exact: true }));
  await screen.findByRole("alert"); expect(screen.getByText("candidate.pdf")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Đánh giá CV", exact: true }));
  await screen.findByText(/\/rubrics\/review\/report-42/);
  expect(mocks.rate).toHaveBeenCalledTimes(2);
  const requestId = mocks.rate.mock.calls[0][3];
  expect(requestId).toBeTruthy();
  expect(mocks.rate).toHaveBeenLastCalledWith(file, "Backend Developer", "Java and SQL", requestId);
});
it("restores a draft from the return URL and removes it after successful evaluation", async () => {
  mocks.auth.isAuthenticated = true;
  const file = new File(["CV"], "restored.docx");
  mocks.load.mockResolvedValue({ id: "draft-42", file, targetRole: "Data Engineer", jobDescription: "Python" });
  mocks.rate.mockResolvedValue({ id: "saved-report" });
  open("/try-cv?draft=draft-42");
  await screen.findByText("restored.docx");
  expect((screen.getByLabelText(/Vị trí ứng tuyển/) as HTMLInputElement).value).toBe("Data Engineer");
  fireEvent.click(screen.getByRole("button", { name: "Đánh giá CV", exact: true }));
  await screen.findByText(/\/rubrics\/review\/saved-report/);
  expect(mocks.remove).toHaveBeenCalledWith("draft-42");
});
it("rejects unsupported or empty files without sending them", () => {
  open(); select(new File(["bad"], "candidate.txt"));
  expect(screen.getByRole("alert").textContent).toContain("PDF hoặc DOCX");
  select(new File([], "empty.pdf"));
  expect(screen.getByRole("alert").textContent).toContain("có nội dung");
  expect(mocks.rate).not.toHaveBeenCalled(); expect(mocks.save).not.toHaveBeenCalled();
});
it("allows choosing a new file when the return draft expired", async () => {
  open("/try-cv?draft=expired");
  await screen.findByRole("alert");
  await waitFor(() => expect((screen.getByRole("button", { name: "Chọn file CV" }) as HTMLButtonElement).disabled).toBe(false));
  select(); expect(screen.getByText("candidate.pdf")).toBeTruthy();
});
it("preserves internal return parameters and rejects external URLs and authentication loops", () => {
  expect(getAuthReturnPath({ from: "/try-cv?draft=42#file" })).toBe("/try-cv?draft=42#file");
  for (const from of ["https://example.com", "//example.com", "/\\example.com", "/login?next=x", "/register/"]) {
    expect(getAuthReturnPath({ from })).toBe("/dashboard");
  }
});
