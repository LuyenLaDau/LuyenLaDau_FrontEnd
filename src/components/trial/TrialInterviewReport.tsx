import { Link } from "react-router-dom";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { FiArrowLeft, FiCheckCircle, FiTarget, FiTrendingUp } from "react-icons/fi";
import type { InterviewFeedbackResponse, InterviewSessionDetailResponse } from "../../types";
import { prefersReducedMotion, useCountUp } from "../../hooks/useMotion";
import "./TrialInterviewReport.css";

const dimensions = [
  ["technicalScore", "Kỹ thuật"], ["communicationScore", "Giao tiếp"],
  ["problemSolvingScore", "Giải quyết vấn đề"], ["systemDesignScore", "Thiết kế hệ thống"],
  ["confidenceScore", "Tự tin"], ["cultureFitScore", "Hợp tác & văn hóa"],
] as const;
const list = (text?: string) => {
  if (!text?.trim()) return [];
  try { const items: unknown = JSON.parse(text); if (Array.isArray(items)) return items.filter((item): item is string => typeof item === "string" && !!item.trim()); }
  catch { /* Stored feedback normally uses one item per line. */ }
  return text.split(/\r?\n/).map(item => item.trim().replace(/^[-•*]\s*/, "")).filter(Boolean);
};
const score = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;

export default function TrialInterviewReport({ feedback, session }: { feedback: InterviewFeedbackResponse; session: InterviewSessionDetailResponse | null }) {
  const skills = dimensions.map(([key, subject]) => ({ subject, value: score(feedback[key]) }));
  const measured = skills.filter((skill): skill is (typeof skills)[number] & { value: number } => skill.value !== null);
  const strongest = [...measured].sort((a, b) => b.value - a.value)[0];
  const weakest = [...measured].sort((a, b) => a.value - b.value)[0];
  const total = score(feedback.overallScore);
  const animatedTotal = useCountUp(total ?? 0, 640);
  const sections = [
    { title: "Điểm mạnh", items: list(feedback.strengths), empty: "Chưa có nhận xét điểm mạnh cho phiên này.", icon: <FiCheckCircle />, tone: "strength" },
    { title: "Điểm cần cải thiện", items: list(feedback.weaknesses), empty: "Chưa có nhận xét cần cải thiện cho phiên này.", icon: <FiTarget />, tone: "improve" },
    { title: "Gợi ý luyện tập tiếp theo", items: list(feedback.recommendations), empty: "Chưa có đề xuất luyện tập cho phiên này.", icon: <FiTrendingUp />, tone: "practice" },
  ];
  return <>
    <header className="trial-report__header">
      <div><Link to="/try-interview" className="trial-report__back"><FiArrowLeft /> Phỏng vấn thử</Link><p className="trial-interview__eyebrow">BÁO CÁO BUỔI LUYỆN TẬP</p><h1>Đánh giá phỏng vấn</h1>
        <p>{session?.targetRole || "Buổi phỏng vấn thử"}{session?.personaName ? ` · ${session.personaName}` : ""}</p></div>
      <div className="trial-report__overall motion-enter" aria-label={total !== null ? `Điểm tổng kết ${total}/100` : undefined}><span>ĐIỂM TỔNG KẾT</span><strong>{total !== null ? animatedTotal : "—"}<small>/100</small></strong><span className="trial-report__rating motion-verdict">{feedback.overallRating || "Chưa có xếp loại"}</span></div>
    </header>
    <section className="trial-report__summary"><h2>Nhận xét tổng quan</h2><p>{feedback.summaryComment || "Chưa có nhận xét tổng quan."}</p></section>
    <div className="trial-report__analysis">
      <section className="trial-report__panel"><p className="trial-interview__eyebrow">HỒ SƠ KỸ NĂNG</p><h2>Điểm mạnh và hướng cải thiện</h2>
        <div className="trial-report__radar" role="img" aria-label="Biểu đồ radar điểm các kỹ năng phỏng vấn">
          {measured.length >= 3 ? <ResponsiveContainer width="100%" height="100%"><RadarChart data={measured} outerRadius="65%" margin={{ top: 18, right: 35, bottom: 18, left: 35 }}>
            <PolarGrid stroke="#d8d4c8" /><PolarAngleAxis dataKey="subject" tick={({ x, y, payload, textAnchor }) => {
              const label = String(payload.value);
              const lines = label === "Giải quyết vấn đề" ? ["Giải quyết", "vấn đề"] : label === "Thiết kế hệ thống" ? ["Thiết kế", "hệ thống"] : label === "Hợp tác & văn hóa" ? ["Hợp tác &", "văn hóa"] : [label];
              return <text x={x} y={y} textAnchor={textAnchor} fill="#1c1c1c" fontSize={11}>{lines.map((line, index) => <tspan key={line} x={x} dy={index ? 13 : 0}>{line}</tspan>)}</text>;
            }} />
            <PolarRadiusAxis domain={[0, 100]} ticks={[25, 50, 75, 100]} tick={{ fontSize: 10, fill: "#787776" }} axisLine={false} />
            <Radar name="Điểm kỹ năng" dataKey="value" stroke="#8a6d1f" fill="#8a6d1f" fillOpacity={0.22} strokeWidth={2} isAnimationActive={!prefersReducedMotion()} animationDuration={640} />
            <Tooltip formatter={value => [`${value}/100`, "Điểm kỹ năng"]} />
          </RadarChart></ResponsiveContainer> : <p>Chưa đủ điểm kỹ năng để vẽ biểu đồ radar.</p>}
        </div>
        {measured.length > 0 && <div className="trial-report__highlights"><p><span>Nổi bật nhất</span><strong>{strongest.subject} · {strongest.value}/100</strong></p><p><span>Điểm thấp nhất trong phiên</span><strong>{weakest.subject} · {weakest.value}/100</strong></p></div>}
      </section>
      <section className="trial-report__panel"><p className="trial-interview__eyebrow">THANG ĐIỂM 100</p><h2>Chi tiết từng kỹ năng</h2>
        <div className="trial-report__skills">{skills.map(skill => <div className="trial-report__skill" key={skill.subject}>
          <div><strong>{skill.subject}</strong><span>{skill.value === null ? "Chưa có điểm" : `${skill.value}/100`}</span></div>
          {skill.value !== null && <meter min={0} max={100} value={skill.value} aria-label={skill.subject} />}
        </div>)}</div><p className="trial-report__caption">Điểm và nhận xét dựa trên câu trả lời trong phiên này. Các kỹ năng chưa có điểm được giữ trống.</p>
      </section>
    </div>
    <div className="trial-report__feedback motion-stagger">{sections.map(section => <section key={section.tone} className={`trial-report__panel trial-report__panel--${section.tone}`}>
      <h2>{section.icon}{section.title}</h2>{section.items.length ? <ul>{section.items.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="trial-report__caption">{section.empty}</p>}
    </section>)}</div>
    <footer className="trial-report__footer"><p>Tiếp tục luyện tập để theo dõi sự tiến bộ của bạn.</p><div><Link className="trial-interview__button trial-interview__button--secondary" viewTransition to="/try-cv">Thử đánh giá CV</Link><Link className="trial-interview__button" viewTransition to="/register" state={{ from: "/interviews" }}>Tạo tài khoản để luyện tiếp</Link></div></footer>
  </>;
}
