import { useState, useRef, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components";
import { FiUpload } from "react-icons/fi";
import { interviewService } from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";
import { activateOnKeyboard } from "../../utils/keyboard";

/**
 * CVUploadPage - Welcome & CV Upload (Onboarding Step 1)
 * Drag-and-drop CV upload with file validation
 */
export default function CVUploadPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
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
    if (!file) { navigate("/setup"); return; }
    setIsParsing(true); setError("");
    try {
      const parsed = await interviewService.parseCv(file);
      if (parsed.status !== "success" || !parsed.markdown_text) throw new Error("Chưa đọc được nội dung CV.");
      navigate("/setup", { state: { cvMarkdown: parsed.markdown_text } });
    } catch (failure) { setError(getApiErrorMessage(failure, "Không thể đọc CV. Vui lòng thử lại.")); }
    finally { setIsParsing(false); }
  };

  return (
    <div className="cv-upload">
      <div className="cv-upload__card">
        {/* ── Header ── */}
        <h1 className="cv-upload__title">Let's see where you stand</h1>
        <p className="cv-upload__subtitle">
          Upload your current curriculum vitae or resume. Our system will analyze your
          credentials to tailor your examination parameters.
        </p>

        {/* ── Drop Zone ── */}
        <div
          className={`cv-upload__dropzone ${isDragging ? "cv-upload__dropzone--active" : ""} ${file ? "cv-upload__dropzone--has-file" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label="Chọn CV để tải lên"
          onKeyDown={event => activateOnKeyboard(event, () => fileInputRef.current?.click())}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx"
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
                Drop CV Here · PDF/DOCX · Max 10MB
              </p>
              <p className="font-label text-base uppercase tracking-widest text-neutral-400 mt-1">
                or click to browse
              </p>
            </div>
          )}
        </div>

        {error && <p role="alert">{error}</p>}
        <Button
          id="btn-cv-continue"
          variant="secondary"
          size="lg"
          fullWidth
          onClick={handleContinue}
          disabled={isParsing}
          className="mt-6"
        >
          {isParsing ? "Đang đọc CV..." : "Continue"}
        </Button>

        <button
          onClick={() => navigate("/setup")}
          disabled={isParsing}
          className="cv-upload__skip font-label text-base uppercase tracking-widest text-neutral-400 hover:text-secondary transition-colors underline mt-3"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
