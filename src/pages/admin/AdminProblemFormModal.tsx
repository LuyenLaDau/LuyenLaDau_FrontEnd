import { useState } from "react";
import { parseProblemLanguages } from "../../utils/problemValidation";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  FiX, FiPlus, FiTrash2, FiEye, FiEyeOff, FiSave,
} from "react-icons/fi";
import type {
  AdminProblemResponse, CreateProblemRequest, AdminProblemTestCaseItem,
  AdminProblemExampleItem,
} from "../../types/admin.types";

interface Props {
  problem: AdminProblemResponse | null; // null = create mode
  onSave: (data: CreateProblemRequest) => Promise<void>;
  onClose: () => void;
  isSaving: boolean;
  maxTimeLimitSeconds?: number;
}

const DIFFICULTY_OPTIONS = ["EASY", "MEDIUM", "HARD"] as const;

const EMPTY_EXAMPLE: AdminProblemExampleItem = { input: "", output: "", explanation: "" };
const EMPTY_TEST_CASE: AdminProblemTestCaseItem = {
  input: "", expectedOutput: "", isHidden: false, orderIndex: 0,
};

export default function AdminProblemFormModal(props: Props) {
  return <ProblemForm key={props.problem?.id ?? "new"} {...props} />;
}

function ProblemForm({ problem, onSave, onClose, isSaving, maxTimeLimitSeconds = 60 }: Props) {
  const isEdit = !!problem;

  // ── Form state ──
  const [code, setCode] = useState(problem?.code ?? "");
  const [title, setTitle] = useState(problem?.title ?? "");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">(problem?.difficulty ?? "EASY");
  const [category, setCategory] = useState(problem?.category ?? "");
  const [description, setDescription] = useState(problem?.description ?? "");
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(problem?.timeLimitSeconds ?? Math.min(10, maxTimeLimitSeconds));
  const [acceptedRate, setAcceptedRate] = useState(problem?.acceptedRate ?? "");
  const [timeLimitDisplay, setTimeLimitDisplay] = useState(problem?.timeLimitDisplay ?? "");
  const [examples, setExamples] = useState<AdminProblemExampleItem[]>(problem?.examples?.length ? problem.examples : [{ ...EMPTY_EXAMPLE }]);
  const [constraints, setConstraints] = useState<string[]>(problem?.constraints?.length ? problem.constraints : [""]);
  const [testCases, setTestCases] = useState<AdminProblemTestCaseItem[]>(problem?.testCases?.length ? problem.testCases : [{ ...EMPTY_TEST_CASE }]);
  const [languagesJson, setLanguagesJson] = useState(() => JSON.stringify(problem?.languages ?? {}, null, 2));
  const [saveError, setSaveError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"basic" | "content" | "tests" | "code">("basic");

  // ── Handlers ──
  const handleSubmit = async () => {
    if (isSaving) return;
    setSaveError(null);
    if (!Number.isInteger(timeLimitSeconds) || timeLimitSeconds < 1 || timeLimitSeconds > maxTimeLimitSeconds) {
      setActiveTab("basic");
      setSaveError(`Time limit phải là số nguyên từ 1 đến ${maxTimeLimitSeconds} giây.`);
      return;
    }
    let parsedLanguages;
    try {
      parsedLanguages = parseProblemLanguages(languagesJson);
    } catch (error: unknown) {
      setActiveTab("code");
      setSaveError(getApiErrorMessage(error, "Boilerplate không hợp lệ."));
      return;
    }

    const payload: CreateProblemRequest = {
      ...(problem ? { version: problem.version ?? 0 } : { status: "DRAFT" as const }),
      code: code.trim(),
      title: title.trim(),
      difficulty,
      category: category.trim(),
      description: description.trim(),
      examples: examples.filter(e => e.input.trim() || e.output.trim()),
      constraints: constraints.filter(c => c.trim()),
      timeLimitSeconds,
      languages: parsedLanguages,
      testCases: testCases.map((tc, index) => ({
        input: tc.input, expectedOutput: tc.expectedOutput, isHidden: !!tc.isHidden, orderIndex: index + 1,
      })),
      acceptedRate: acceptedRate.trim(),
      timeLimitDisplay: timeLimitDisplay.trim(),
    };

    try {
      await onSave(payload);
    } catch (error: unknown) {
      setSaveError(getApiErrorMessage(error, "Không thể lưu bài. Vui lòng thử lại."));
    }
  };

  // ── Example helpers ──
  const addExample = () => setExamples([...examples, { ...EMPTY_EXAMPLE }]);
  const removeExample = (i: number) => setExamples(examples.filter((_, idx) => idx !== i));
  const updateExample = (i: number, field: keyof AdminProblemExampleItem, value: string) => {
    const updated = [...examples];
    updated[i] = { ...updated[i], [field]: value };
    setExamples(updated);
  };

  // ── Constraint helpers ──
  const addConstraint = () => setConstraints([...constraints, ""]);
  const removeConstraint = (i: number) => setConstraints(constraints.filter((_, idx) => idx !== i));
  const updateConstraint = (i: number, value: string) => {
    const updated = [...constraints];
    updated[i] = value;
    setConstraints(updated);
  };

  // ── Test case helpers ──
  const addTestCase = () => setTestCases([...testCases, { ...EMPTY_TEST_CASE, orderIndex: testCases.length + 1 }]);
  const removeTestCase = (i: number) => setTestCases(testCases.filter((_, idx) => idx !== i));
  const updateTestCase = (i: number, field: keyof AdminProblemTestCaseItem, value: string | boolean | number) => {
    const updated = [...testCases];
    updated[i] = { ...updated[i], [field]: value };
    setTestCases(updated);
  };

  const tabs = [
    { key: "basic" as const, label: "Thông tin cơ bản" },
    { key: "content" as const, label: "Nội dung" },
    { key: "tests" as const, label: `Test Cases (${testCases.length})` },
    { key: "code" as const, label: "Boilerplate Code" },
  ];

  return (
    <div className="admin-problem-modal__overlay" onClick={() => !isSaving && onClose()}>
      <div className="admin-problem-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="admin-problem-modal__header">
          <h2 className="admin-problem-modal__title">
            {isEdit ? `Sửa Problem: ${problem.code}` : "Tạo Problem Mới"}
          </h2>
          <button
            className="admin-problem-modal__close"
            onClick={onClose}
            disabled={isSaving}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="admin-problem-modal__tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`admin-problem-modal__tab ${activeTab === tab.key ? "admin-problem-modal__tab--active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="admin-problem-modal__body">
          {saveError && <div className="admin-problems__error" role="alert">{saveError}</div>}
          {/* ── TAB: Basic Info ── */}
          {activeTab === "basic" && (
            <div className="admin-problem-modal__section">
              <div className="admin-problem-modal__row">
                <div className="admin-problem-modal__field">
                  <label>Mã bài (Code) *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="#001"
                    maxLength={10}
                  />
                </div>
                <div className="admin-problem-modal__field">
                  <label>Độ khó *</label>
                  <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}>
                    {DIFFICULTY_OPTIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-problem-modal__field">
                <label>Tiêu đề *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Two Sum"
                  maxLength={200}
                />
              </div>

              <div className="admin-problem-modal__row">
                <div className="admin-problem-modal__field">
                  <label>Category *</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Arrays"
                    maxLength={100}
                  />
                </div>
                <div className="admin-problem-modal__field">
                  <label>Time Limit (seconds)</label>
                  <input
                    type="number"
                    value={timeLimitSeconds}
                    onChange={(e) => setTimeLimitSeconds(Number(e.target.value))}
                    min={1}
                    max={maxTimeLimitSeconds}
                  />
                </div>
              </div>

              <div className="admin-problem-modal__row">
                <div className="admin-problem-modal__field">
                  <label>Accepted Rate</label>
                  <input
                    type="text"
                    value={acceptedRate}
                    onChange={(e) => setAcceptedRate(e.target.value)}
                    placeholder="49.8%"
                    maxLength={20}
                  />
                </div>
                <div className="admin-problem-modal__field">
                  <label>Time Limit Display</label>
                  <input
                    type="text"
                    value={timeLimitDisplay}
                    onChange={(e) => setTimeLimitDisplay(e.target.value)}
                    placeholder="30 mins"
                    maxLength={20}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── TAB: Content ── */}
          {activeTab === "content" && (
            <div className="admin-problem-modal__section">
              <div className="admin-problem-modal__field">
                <label>Mô tả (Markdown) *</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả bài toán... (hỗ trợ Markdown)"
                  rows={8}
                />
              </div>

              {/* Examples */}
              <div className="admin-problem-modal__field">
                <div className="admin-problem-modal__field-header">
                  <label>Examples</label>
                  <button type="button" className="admin-problem-modal__add-btn" onClick={addExample}>
                    <FiPlus size={14} /> Thêm
                  </button>
                </div>
                {examples.map((ex, i) => (
                  <div key={i} className="admin-problem-modal__dynamic-item">
                    <div className="admin-problem-modal__dynamic-fields">
                      <input
                        type="text"
                        placeholder="Input"
                        value={ex.input}
                        onChange={(e) => updateExample(i, "input", e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Output"
                        value={ex.output}
                        onChange={(e) => updateExample(i, "output", e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Explanation (tùy chọn)"
                        value={ex.explanation || ""}
                        onChange={(e) => updateExample(i, "explanation", e.target.value)}
                      />
                    </div>
                    {examples.length > 1 && (
                      <button
                        type="button"
                        className="admin-problem-modal__remove-btn"
                        onClick={() => removeExample(i)}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Constraints */}
              <div className="admin-problem-modal__field">
                <div className="admin-problem-modal__field-header">
                  <label>Constraints</label>
                  <button type="button" className="admin-problem-modal__add-btn" onClick={addConstraint}>
                    <FiPlus size={14} /> Thêm
                  </button>
                </div>
                {constraints.map((c, i) => (
                  <div key={i} className="admin-problem-modal__dynamic-item">
                    <input
                      type="text"
                      placeholder="2 <= nums.length <= 10^4"
                      value={c}
                      onChange={(e) => updateConstraint(i, e.target.value)}
                    />
                    {constraints.length > 1 && (
                      <button
                        type="button"
                        className="admin-problem-modal__remove-btn"
                        onClick={() => removeConstraint(i)}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB: Test Cases ── */}
          {activeTab === "tests" && (
            <div className="admin-problem-modal__section">
              <div className="admin-problem-modal__field-header" style={{ marginBottom: 12 }}>
                <label>Test Cases ({testCases.length})</label>
                <button type="button" className="admin-problem-modal__add-btn" onClick={addTestCase}>
                  <FiPlus size={14} /> Thêm Test Case
                </button>
              </div>

              {testCases.map((tc, i) => (
                <div key={i} className="admin-problem-modal__test-case">
                  <div className="admin-problem-modal__test-case-header">
                    <span className="admin-problem-modal__test-case-label">
                      Test #{i + 1}
                    </span>
                    <div className="admin-problem-modal__test-case-actions">
                      <button
                        type="button"
                        className={`admin-problem-modal__toggle-btn ${tc.isHidden ? "admin-problem-modal__toggle-btn--hidden" : ""}`}
                        onClick={() => updateTestCase(i, "isHidden", !tc.isHidden)}
                        title={tc.isHidden ? "Hidden (chỉ dùng khi Submit)" : "Visible (hiển thị cho user)"}
                      >
                        {tc.isHidden ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                        {tc.isHidden ? "Hidden" : "Visible"}
                      </button>
                      {testCases.length > 1 && (
                        <button
                          type="button"
                          className="admin-problem-modal__remove-btn"
                          onClick={() => removeTestCase(i)}
                          aria-label={`Xóa test ${i + 1}`}
                        >
                          <FiTrash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="admin-problem-modal__test-case-fields">
                    <div className="admin-problem-modal__field">
                      <label>Input</label>
                      <textarea
                        value={tc.input}
                        onChange={(e) => updateTestCase(i, "input", e.target.value)}
                        placeholder="2\n3 7"
                        rows={3}
                      />
                    </div>
                    <div className="admin-problem-modal__field">
                      <label>Expected Output</label>
                      <textarea
                        value={tc.expectedOutput}
                        onChange={(e) => updateTestCase(i, "expectedOutput", e.target.value)}
                        placeholder="[0,1]"
                        rows={3}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── TAB: Boilerplate Code ── */}
          {activeTab === "code" && (
            <div className="admin-problem-modal__section">
              <div className="admin-problem-modal__field">
                <label>Boilerplate Code (JSON)</label>
                <p className="admin-problem-modal__hint">
                  Format: {`{"python": {"label":"Python 3", "filename":"solution.py", "monacoLanguage":"python", "code":"...", "solutionCode":"...", "ioCode":"..."}, ...}`}
                </p>
                <textarea
                  value={languagesJson}
                  onChange={(e) => setLanguagesJson(e.target.value)}
                  rows={16}
                  className="admin-problem-modal__code-editor"
                  aria-label="Boilerplate Code JSON"
                  spellCheck={false}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="admin-problem-modal__footer">
          <button
            className="admin-problem-modal__btn admin-problem-modal__btn--cancel"
            onClick={onClose}
            disabled={isSaving}
          >
            Hủy
          </button>
          <button
            className="admin-problem-modal__btn admin-problem-modal__btn--save"
            onClick={handleSubmit}
            disabled={isSaving || !code.trim() || !title.trim() || !category.trim() || !description.trim()}
          >
            {isSaving ? (
              <>
                <div className="admin-users__btn-spinner" />
                Đang lưu...
              </>
            ) : (
              <>
                <FiSave size={14} />
                {isEdit ? "Cập nhật" : "Tạo mới"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
