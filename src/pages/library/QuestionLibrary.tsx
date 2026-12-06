import { useEffect, useRef, useState } from "react";
import { FiArrowRight, FiBookmark, FiBookOpen, FiCheck, FiChevronDown, FiChevronUp, FiEdit3, FiLoader, FiSearch } from "react-icons/fi";
import Pagination from "../../components/ui/Pagination";
import Skeleton from "../../components/ui/Skeleton";
import { questionBankService } from "../../services";
import type { QuestionBankFilters, QuestionBankPageResponse } from "../../types";
import type { QuestionStudyStatus, SavedQuestionSummary } from "../../types/questionBank.types";
import { getApiErrorMessage } from "../../utils/apiError";
import { getQuestionCategoryLabel, getQuestionLevelLabel } from "../../utils/questionBankLabels";
import QuestionStudyPanel from "./QuestionStudyPanel";
import { studyLabels } from "./studyStatus";
import "./QuestionLibrary.css";
import "../../styles/workspaces.css";

type Scope = "all" | "saved";
export default function QuestionLibrary() {
  const [query, setQuery] = useState({ category: "All", level: "All", keyword: "", page: 0, size: 12, scope: "all" as Scope, studyStatus: "ALL" as QuestionStudyStatus | "ALL" });
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<QuestionBankFilters>({ categories: [], levels: [], domains: [] });
  const [filtersError, setFiltersError] = useState<string | null>(null);
  const [filtersRetry, setFiltersRetry] = useState(0);
  const [retry, setRetry] = useState(0);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; data: QuestionBankPageResponse | null; error: string | null }>({ key: "", data: null, error: null });
  const [personal, setPersonal] = useState<{ key: string; ids: string[]; error: string | null }>({ key: "", ids: [], error: null });
  const [summary, setSummary] = useState<SavedQuestionSummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesId, setNotesId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [pending, setPending] = useState<string[]>([]);
  const mutations = useRef(new Set<string>());
  const results = useRef<HTMLDivElement>(null);
  const { category, level, keyword, page, size, scope, studyStatus } = query;
  const requestKey = JSON.stringify([category, level, keyword, page, size, scope, studyStatus, retry, scope === "saved" ? revision : 0]);
  const current = result.key === requestKey;
  const questions = current ? result.data?.content ?? [] : [];
  const totalElements = current ? result.data?.totalElements ?? 0 : 0;
  const totalPages = current ? result.data?.totalPages ?? 0 : 0;
  const loading = !current || keyword !== searchQuery.trim();
  const error = current ? result.error : null;
  const idsKey = questions.map(question => question.id).join(",");
  const personalKey = JSON.stringify([idsKey, revision]);
  const personalReady = personal.key === personalKey && !personal.error;
  const savedIds = new Set(personal.ids);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(previous => previous.keyword === searchQuery.trim() ? previous : { ...previous, keyword: searchQuery.trim(), page: 0 }), 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const controller = new AbortController();
    questionBankService.getFilters(controller.signal).then(value => {
      if (!controller.signal.aborted) { setFilters(value); setFiltersError(null); }
    }).catch(error => { if (!controller.signal.aborted) setFiltersError(getApiErrorMessage(error, "Không thể tải bộ lọc câu hỏi.")); });
    return () => controller.abort();
  }, [filtersRetry]);

  useEffect(() => {
    const controller = new AbortController();
    const params = { category: category === "All" ? undefined : category, level: level === "All" ? undefined : level, keyword: keyword || undefined, page, size };
    const task = scope === "all" ? questionBankService.getQuestions(params, controller.signal) :
      questionBankService.getSavedQuestions({ ...params, studyStatus: studyStatus === "ALL" ? undefined : studyStatus }, controller.signal)
        .then(value => ({ ...value, content: value.content.map(record => record.question) } as QuestionBankPageResponse));
    task.then(data => {
      if (controller.signal.aborted) return;
      const lastPage = Math.max(0, data.totalPages - 1);
      if (page > lastPage) { setQuery(previous => ({ ...previous, page: lastPage })); return; }
      setResult({ key: requestKey, data, error: null });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ key: requestKey, data: null, error: getApiErrorMessage(error, "Không thể tải câu hỏi. Vui lòng thử lại.") });
    });
    return () => controller.abort();
  }, [category, level, keyword, page, size, scope, studyStatus, requestKey]);

  useEffect(() => {
    const controller = new AbortController();
    const key = JSON.stringify([idsKey, revision]);
    questionBankService.getSavedIds(idsKey ? idsKey.split(",") : [], controller.signal).then(ids => {
      if (!controller.signal.aborted) setPersonal({ key, ids, error: null });
    }).catch(error => { if (!controller.signal.aborted) setPersonal({ key, ids: [], error: getApiErrorMessage(error, "Không thể kiểm tra câu hỏi đã lưu.") }); });
    return () => controller.abort();
  }, [idsKey, revision]);

  useEffect(() => {
    const controller = new AbortController();
    questionBankService.getSavedSummary(controller.signal).then(value => {
      if (!controller.signal.aborted) { setSummary(value); setSummaryError(null); }
    }).catch(error => { if (!controller.signal.aborted) setSummaryError(getApiErrorMessage(error, "Không thể tải tiến độ ôn tập.")); });
    return () => controller.abort();
  }, [revision]);

  const changeScope = (next: Scope, status: QuestionStudyStatus | "ALL" = "ALL") => {
    setExpandedId(null); setNotesId(null);
    setQuery(previous => ({ ...previous, scope: next, studyStatus: status, page: 0 }));
  };
  const changeFilter = (field: "category" | "level", value: string) => {
    setExpandedId(null); setNotesId(null); setQuery(previous => ({ ...previous, [field]: value, page: 0 }));
  };
  const toggleSave = async (id: string) => {
    if (!personalReady || mutations.current.has(id)) return;
    const wasSaved = savedIds.has(id);
    mutations.current.add(id); setPending(previous => [...previous, id]); setMutationError(null); setNotice("");
    try {
      if (wasSaved) await questionBankService.unsaveQuestion(id); else await questionBankService.saveQuestion(id);
      if (wasSaved && notesId === id) setNotesId(null);
      if (!wasSaved) setNotesId(id);
      setNotice(wasSaved ? "Đã bỏ lưu câu hỏi." : "Đã lưu câu hỏi. Chọn trạng thái ôn tập bên dưới rồi bấm Lưu thay đổi.");
      setRevision(previous => previous + 1);
    } catch (error) { setMutationError(getApiErrorMessage(error, "Chưa cập nhật được câu hỏi đã lưu. Vui lòng thử lại.")); }
    finally { mutations.current.delete(id); setPending(previous => previous.filter(value => value !== id)); }
  };
  const scrollToResults = () => results.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });

  return <div className="question-library practice-workspace">
    <header className="question-library__hero">
      <h1>Ngân hàng câu hỏi</h1>
      <button className="question-library__text-link" onClick={() => { changeScope("saved"); scrollToResults(); }}>Mở góc ôn tập của tôi <FiArrowRight size={16} /></button>
    </header>

    <div className="question-library__workspace">
      <aside className="question-library__sidebar">
        <nav className="question-library__collection" aria-label="Bộ sưu tập câu hỏi">
          <button className={scope === "all" ? "is-active" : ""} aria-pressed={scope === "all"} onClick={() => changeScope("all")}><FiBookOpen size={17} />Khám phá thư viện</button>
          <button className={scope === "saved" ? "is-active" : ""} aria-pressed={scope === "saved"} onClick={() => changeScope("saved")}><FiBookmark size={17} />Câu hỏi đã lưu<span>{summary?.total ?? "—"}</span></button>
        </nav>
        <div className="question-library__subject-heading"><span className="question-library__eyebrow">CHỦ ĐỀ</span><span>{filters.categories.length}</span></div>
        <nav className="question-library__subjects" aria-label="Lọc theo chủ đề">
          {["All", ...filters.categories].map((value, index) => <button key={value} aria-pressed={category === value}
            className={category === value ? "question-library__subject--active" : ""} onClick={() => changeFilter("category", value)}>
            <span className="question-library__subject-index" aria-hidden="true">{index === 0 ? "◇" : String(index).padStart(2, "0")}</span><span>{getQuestionCategoryLabel(value)}</span>
            {category === value && <span className="question-library__subject-dot" />}
          </button>)}
        </nav>
        <section className="question-library__progress"><span className="question-library__eyebrow">GÓC ÔN TẬP</span><h2>Từng bước ghi nhớ</h2>
          <p>Không cần học hết hôm nay.<br />Chỉ cần tốt hơn hôm qua.</p>
          {summary ? <>
            <div className="question-library__progress-track" role="progressbar" aria-label="Tỷ lệ câu hỏi đã nắm vững" aria-valuenow={summary.total ? Math.round(summary.mastered / summary.total * 100) : 0} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ "--value": summary.total ? Math.min(Math.max(summary.mastered / summary.total, 0), 1) : 0 } as React.CSSProperties} /></div>
            {([['TO_REVIEW', summary.toReview], ['REVIEWING', summary.reviewing], ['MASTERED', summary.mastered]] as const).map(([value, count]) =>
              <button key={value} className="question-library__study-status" data-study-status={value} aria-pressed={scope === "saved" && studyStatus === value} onClick={() => changeScope("saved", value)}><span className={`question-library__status-dot question-library__status-dot--${value.toLowerCase()}`} />{studyLabels[value]}<strong>{count}</strong></button>)}
          </> : !summaryError && (
            <div className="motion-skeleton-group" aria-hidden="true" style={{ display: "grid", gap: "0.6rem", marginTop: "1rem" }}>
              <Skeleton width="100%" height={6} />
              <Skeleton width="85%" height={18} />
              <Skeleton width="78%" height={18} />
              <Skeleton width="82%" height={18} />
            </div>
          )}
          {summaryError && <div className="question-library__inline-error" role="alert"><p>{summaryError}</p><button onClick={() => setRevision(value => value + 1)}>Tải lại tiến độ</button></div>}
        </section>
      </aside>

      <section className="question-library__content" aria-label="Danh sách câu hỏi" ref={results}>
        <div className="question-library__content-heading"><div><span className="question-library__eyebrow">{scope === "all" ? "KIẾN THỨC CHO BUỔI PHỎNG VẤN" : "BỘ SƯU TẬP CÁ NHÂN"}</span>
          <h2>{scope === "all" ? "Chọn một câu hỏi để bắt đầu" : "Những điều bạn muốn ghi nhớ"}</h2></div><span className="question-library__result-count">{loading ? "…" : totalElements} câu hỏi</span></div>
        <p className="question-library__study-help">Lưu câu hỏi, sau đó chọn <strong>Ôn tập & ghi chú</strong> để đánh dấu Muốn ôn tập, Đang ôn tập hoặc Đã nắm vững.</p>
        <div className="question-library__search"><FiSearch size={19} /><input type="search" placeholder="Tìm kiếm câu hỏi..." aria-label="Tìm câu hỏi" value={searchQuery}
          onChange={event => { setSearchQuery(event.target.value); setExpandedId(null); setNotesId(null); }} /><kbd aria-hidden="true">TÌM KIẾM</kbd></div>
        <div className="question-library__filter-row"><div className="question-library__levels" aria-label="Lọc theo cấp độ">
          {["All", ...filters.levels].map(value => <button key={value} aria-pressed={level === value} className={level === value ? "is-active" : ""} onClick={() => changeFilter("level", value)}>{getQuestionLevelLabel(value)}</button>)}</div>
          {scope === "saved" && <select aria-label="Trạng thái ôn tập" value={studyStatus} onChange={event => { setExpandedId(null); setNotesId(null); setQuery(previous => ({ ...previous, studyStatus: event.target.value as typeof studyStatus, page: 0 })); }}>
            <option value="ALL">Mọi trạng thái</option>{Object.entries(studyLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>}
        </div>
        {filtersError && <div className="question-library__error" role="alert"><p>Không thể tải bộ lọc câu hỏi: {filtersError}</p><button onClick={() => setFiltersRetry(value => value + 1)}>Tải lại bộ lọc</button></div>}
        {personal.error && personal.key === personalKey && <div className="question-library__error" role="alert"><p>{personal.error}</p><button onClick={() => setRevision(value => value + 1)}>Tải lại trạng thái lưu</button></div>}
        <div className="question-library__feedback" aria-live="polite">{notice && <span className="motion-enter-subtle"><FiCheck size={15} />{notice}</span>}</div>
        {mutationError && <p className="question-library__error" role="alert">{mutationError}</p>}
        {loading ? (
          <div
            className="question-library__list motion-skeleton-group"
            role="status"
            aria-label="Đang tải danh sách câu hỏi"
          >
            <span className="lld-sr-only">Đang tải câu hỏi...</span>
            {[0, 1, 2, 3, 4].map((idx) => (
              <div className="question-library__card" key={idx} aria-hidden="true">
                <div className="question-library__number">
                  <Skeleton width={20} height={18} />
                </div>
                <div className="question-library__card-body">
                  <div className="question-library__card-meta">
                    <Skeleton width={96} height={15} />
                    <Skeleton width={74} height={15} />
                  </div>
                  <div style={{ margin: "0.75rem 0" }}>
                    <Skeleton width="88%" height={20} />
                    <div style={{ marginTop: "0.4rem" }}>
                      <Skeleton width="62%" height={18} />
                    </div>
                  </div>
                  <div className="question-library__skills">
                    <Skeleton width={68} height={24} />
                    <Skeleton width={84} height={24} />
                    <Skeleton width={60} height={24} />
                  </div>
                  <div className="question-library__card-actions">
                    <Skeleton width={136} height={32} />
                    <Skeleton width={118} height={32} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ?
          <div className="question-library__error" role="alert"><p>Không thể tải câu hỏi: {error}</p><button onClick={() => setRetry(value => value + 1)}>Thử lại</button></div> : questions.length ?
          <div className="question-library__list motion-content-ready">{questions.map((question, index) => {
            const isSaved = savedIds.has(question.id), isOpen = expandedId === question.id, isPending = pending.includes(question.id);
            return <article className={`question-library__card ${isOpen ? "question-library__card--open" : ""}`} key={question.id}>
              <div className="question-library__number">{String(page * size + index + 1).padStart(2, "0")}</div>
              <div className="question-library__card-body"><div className="question-library__card-meta"><span>{getQuestionCategoryLabel(question.category)}</span><span className={`question-library__level question-library__level--${question.level.toLowerCase()}`}>{getQuestionLevelLabel(question.level)}</span></div>
                <h3>{question.question}</h3><div className="question-library__skills">{question.skills?.map(skill => <span key={skill}>{skill}</span>)}</div>
                <div className="question-library__card-actions"><button className="question-library__answer-toggle" aria-expanded={isOpen} aria-controls={`answer-${question.id}`} onClick={() => setExpandedId(isOpen ? null : question.id)}>
                  {isOpen ? "Ẩn câu trả lời" : "Xem câu trả lời"}{isOpen ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}</button>
                  <div>{isSaved && <button onClick={() => setNotesId(notesId === question.id ? null : question.id)} aria-expanded={notesId === question.id} aria-controls={`study-${question.id}`}><FiEdit3 size={15} />Ôn tập & ghi chú</button>}
                    <button disabled={isPending || !personalReady} aria-pressed={isSaved} aria-label={`${isSaved ? "Bỏ lưu" : "Lưu câu hỏi"}: ${question.question}`} onClick={() => void toggleSave(question.id)} className={isSaved ? "question-library__saved" : ""}>
                      {isPending ? <FiLoader size={16} className="animate-spin" /> : <FiBookmark size={16} fill={isSaved ? "currentColor" : "none"} />}<span>{isPending ? "Đang lưu..." : isSaved ? "Đã lưu" : "Lưu câu hỏi"}</span></button></div>
                </div>
                {isOpen && <div className="question-library__answer" id={`answer-${question.id}`}><span className="question-library__eyebrow">GỢI Ý TRẢ LỜI</span><p>{question.answer}</p><span className="question-library__answer-note">Thử diễn đạt lại bằng một ví dụ từ trải nghiệm của bạn.</span></div>}
                {notesId === question.id && isSaved && <QuestionStudyPanel key={question.id} questionId={question.id} onClose={() => setNotesId(null)} onSaved={() => {
                  setNotice("Đã cập nhật ghi chú và trạng thái ôn tập."); setRevision(value => value + 1);
                }} />}
              </div>
            </article>;
          })}</div> : <div className="question-library__empty"><FiBookmark size={32} strokeWidth={1.3} /><h3>{scope === "saved" ? "Để dành những câu hỏi bạn muốn quay lại" : "Thử một chủ đề hoặc từ khoá khác"}</h3>
            <p>{scope === "saved" ? "Lưu câu hỏi từ thư viện để tạo góc ôn tập của riêng bạn." : "Không tìm thấy câu hỏi nào phù hợp."}</p>
            {scope === "saved" && <button className="question-library__primary" onClick={() => changeScope("all")}>Khám phá thư viện <FiArrowRight size={15} /></button>}</div>}
        {!loading && !error && <Pagination page={page} pageSize={size} totalElements={totalElements} totalPages={totalPages} onPageChange={next => { setExpandedId(null); setNotesId(null); setQuery(previous => ({ ...previous, page: next })); scrollToResults(); }}
          onPageSizeChange={next => { setExpandedId(null); setNotesId(null); setQuery(previous => ({ ...previous, size: next, page: 0 })); scrollToResults(); }} />}
      </section>
    </div>
  </div>;
}
