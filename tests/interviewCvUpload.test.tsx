import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import MockInterviewSetupPage from "../src/pages/interview/MockInterviewSetupPage";

const { parseCv, getPersonas } = vi.hoisted(() => ({ parseCv: vi.fn(), getPersonas: vi.fn() }));
vi.mock("../src/services", () => ({ interviewService: { parseCv, getPersonas } }));

beforeEach(() => {
  vi.resetAllMocks(); sessionStorage.clear();
  getPersonas.mockResolvedValue([]);
  parseCv.mockResolvedValue({ status: "success", markdown_text: "Candidate CV content" });
});

function open() {
  render(<MemoryRouter initialEntries={["/interviews"]}><Routes>
    <Route path="/interviews" element={<MockInterviewSetupPage />} />
    <Route path="/interviews/session" element={<SessionDestination />} />
  </Routes></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Tải Lên CV (PDF/DOCX)" }));
  return screen.getByLabelText("Tệp CV") as HTMLInputElement;
}

function SessionDestination() {
  return <output data-testid="session-payload">{JSON.stringify(useLocation().state)}</output>;
}

it.each(["application/pdf", "", "application/octet-stream", "application/x-pdf"])(
  "accepts a PDF with browser MIME type %s and sends the original file for parsing", async type => {
    const input = open();
    const file = new File(["%PDF-1.7\nCV content"], "Ứng viên.PDF", { type });
    fireEvent.change(input, { target: { files: [file] } });
    await screen.findByText(/Đã phân tích CV thành công/);
    expect(parseCv).toHaveBeenCalledWith(file);
    expect(screen.getByText("Ứng viên.PDF")).toBeTruthy();
    expect(screen.queryByText("Chỉ chấp nhận định dạng .PDF hoặc .DOCX")).toBeNull();
  },
);

it("accepts a DOCX with a generic browser MIME type when dropped into interview setup", async () => {
  open();
  const file = new File(["DOCX content"], "candidate.docx", { type: "application/octet-stream" });
  fireEvent.drop(screen.getByRole("button", { name: "Chọn CV để phỏng vấn" }), { dataTransfer: { files: [file] } });
  await screen.findByText(/Đã phân tích CV thành công/);
  expect(parseCv).toHaveBeenCalledWith(file);
});

it.each([
  { name: "candidate.txt", size: 10, type: "text/plain", message: "Chỉ chấp nhận định dạng .PDF hoặc .DOCX" },
  { name: "empty.pdf", size: 0, type: "application/pdf", message: "File CV không có nội dung. Vui lòng chọn file PDF hoặc DOCX khác." },
  { name: "large.pdf", size: 10 * 1024 * 1024 + 1, type: "application/pdf", message: "Kích thước file không được vượt quá 10MB" },
])("rejects $name before contacting the parser", async ({ name, size, type, message }) => {
  const input = open();
  const file = new File([new Uint8Array(size)], name, { type });
  fireEvent.change(input, { target: { files: [file] } });
  await screen.findByText(message);
  expect(parseCv).not.toHaveBeenCalled();
});

it("shows the parser's rejection when a file named PDF contains an invalid document", async () => {
  parseCv.mockResolvedValue({ status: "error", message: "File is not a PDF" });
  const input = open();
  fireEvent.change(input, { target: { files: [new File(["not a PDF"], "candidate.pdf", { type: "application/octet-stream" })] } });
  await screen.findByText("File is not a PDF");
  expect(screen.queryByText(/Đã phân tích CV thành công/)).toBeNull();
});

it("passes the parsed PDF content through setup into the interview start payload", async () => {
  const input = open();
  const file = new File(["\n%PDF-1.7\nCV content"], "candidate.pdf", { type: "application/pdf" });
  fireEvent.change(input, { target: { files: [file] } });
  await screen.findByText(/Đã phân tích CV thành công/);
  fireEvent.click(screen.getByRole("button", { name: "Tiếp Theo: Chọn Phỏng Vấn Viên" }));
  fireEvent.click(screen.getByRole("button", { name: "Tiếp Theo: Xác Nhận & Khởi Tạo" }));
  fireEvent.click(screen.getByRole("button", { name: "Bắt đầu phỏng vấn" }));
  const state = JSON.parse((await screen.findByTestId("session-payload")).textContent || "{}");
  expect(state.startPayload).toMatchObject({ cvMarkdown: "Candidate CV content", interviewMode: "chat", personaCode: "STRICT_TECH_LEAD" });
  expect(state.startPayload.startRequestId).toBeTruthy();
  expect(state.cvFile).toBeUndefined();
  expect(parseCv).toHaveBeenCalledExactlyOnceWith(file);
});
