import { useState, useRef, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components";
import { FiUpload } from "react-icons/fi";
import { interviewService } from "../../services";
import { trialService } from "../../services/trialService";
import { getApiErrorMessage } from "../../utils/apiError";
import { activateOnKeyboard } from "../../utils/keyboard";
import "./CVUploadPage.css";
import "../../styles/workspaces.css";

/**
 * CVUploadPage - Welcome & CV Upload (Onboarding Step 1)
 * Drag-and-drop CV upload with file validation
 */
export default function CVUploadPage({ isTrial = false }: { isTrial?: boolean }) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    if (isParsing) return;
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isParsing) return;
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && isValidFile(droppedFile)) {
      setFile(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && isValidFile(selected)) {
      setFile(selected);
    }
  };

  const isValidFile = (f: File) => {
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const valid = (validTypes.includes(f.type) || /\.(pdf|docx)$/i.test(f.name)) && f.size > 0 && f.size <= 10 * 1024 * 1024;
    setError(valid ? "" : "Chỉ hỗ trợ PDF/DOCX tối đa 10 MB.");
    return valid;
  };

  const handleContinue = async () => {
    if (isParsing) return;
    if (!file) { setError("Vui lòng chọn CV trước khi tiếp tục."); return; }
    setIsParsing(true); setError("");
    try {
      if (isTrial) await trialService.bootstrap();
      const parsed = isTrial ? await trialService.parseInterviewCv(file) : await interviewService.parseCv(file);
      if (parsed.status !== "success" || !parsed.markdown_text) throw new Error("Chưa đọc được nội dung CV.");
      navigate(isTrial ? "/try-interview/setup" : "/setup", { state: { cvMarkdown: parsed.markdown_text } });
    } catch (failure) { setError(getApiErrorMessage(failure, "Không thể đọc CV. Vui lòng thử lại.")); }
    finally { setIsParsing(false); }
  };

  return (
    <div className="cv-upload practice-workspace">
      <header className="cv-upload__header">
        <h1 className="cv-upload__title">Chuẩn bị hồ sơ phỏng vấn</h1>
        <p className="cv-upload__subtitle">Tải CV để cá nhân hóa buổi luyện tập theo kỹ năng và kinh nghiệm của bạn.</p>
      </header>
      <div className="cv-upload__workspace">
      <div className="cv-upload__card">
        {/* ── Header ── */}
        <h2>CV của bạn</h2>
        <p className="cv-upload__subtitle">
          Chọn hồ sơ hiện tại của bạn. Nội dung CV sẽ được dùng để thiết lập buổi phỏng vấn phù hợp.
        </p>

        {/* ── Drop Zone ── */}
        <div
          className={`cv-upload__dropzone ${isDragging ? "cv-upload__dropzone--active" : ""} ${file ? "cv-upload__dropzone--has-file" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => { if (!isParsing) fileInputRef.current?.click(); }}
          role="button"
          tabIndex={isParsing ? -1 : 0}
          aria-disabled={isParsing}
          aria-label="Chọn CV để tải lên"
          onKeyDown={event => activateOnKeyboard(event, () => { if (!isParsing) fileInputRef.current?.click(); })}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx"
            aria-label="Tệp CV"
            disabled={isParsing}
            onChange={handleFileSelect}
            className="hidden"
          />

          {file ? (
            <div className="cv-upload__file-info">
              <FiUpload size={28} className="text-tertiary" />
              <p className="font-label text-base font-semibold text-primary mt-2">
                {file.name}
              </p>
              <p className="font-label text-base text-neutral-400 mt-1">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          ) : (
            <div className="cv-upload__placeholder">
              <FiUpload size={28} className="text-neutral-400" />
              <p className="font-label text-base font-semibold uppercase tracking-widest text-neutral-500 mt-3">
                Kéo thả CV hoặc nhấn để chọn tệp
              </p>
              <p className="font-label text-base uppercase tracking-widest text-neutral-400 mt-1">
                PDF hoặc DOCX · Tối đa 10 MB
              </p>
            </div>
          )}
        </div>

        {error && <p className="cv-upload__error" role="alert">{error}</p>}
        <Button
          id="btn-cv-continue"
          variant="primary"
          size="lg"
          fullWidth
          onClick={handleContinue}
          disabled={isParsing}
          className="mt-6"
        >
          {isParsing ? "Đang đọc CV..." : "Tiếp tục"}
        </Button>

      </div>
      <aside className="cv-upload__guide" aria-label="Hướng dẫn chuẩn bị CV">
        <h2>Sẵn sàng cho buổi luyện tập</h2>
        <ol>
          <li><strong>Chọn hồ sơ</strong><p>Dùng tệp PDF hoặc DOCX có nội dung, tối đa 10 MB.</p></li>
          <li><strong>Đọc nội dung CV</strong><p>Hệ thống trích xuất thông tin để chuẩn bị ngữ cảnh phỏng vấn.</p></li>
          <li><strong>Thiết lập buổi luyện tập</strong><p>Tiếp tục chọn vị trí ứng tuyển và các tùy chọn phỏng vấn.</p></li>
        </ol>
      </aside>
      </div>
    </div>
  );
}
