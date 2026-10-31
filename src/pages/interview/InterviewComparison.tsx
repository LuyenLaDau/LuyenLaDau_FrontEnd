import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { interviewService } from "../../services";
import type { InterviewFeedbackResponse } from "../../types/interview.types";
import "./InterviewHistory.css";

const dimensions = [
  ["overallScore", "Tổng điểm"], ["technicalScore", "Kỹ thuật"], ["communicationScore", "Giao tiếp"],
  ["problemSolvingScore", "Giải quyết vấn đề"], ["systemDesignScore", "Thiết kế hệ thống"],
  ["confidenceScore", "Tự tin"], ["cultureFitScore", "Văn hóa"],
] as const;
export default function InterviewComparison({ previousId, feedback }: { previousId: string; feedback: InterviewFeedbackResponse }) {
  const [attempt, setAttempt] = useState(0);
  const key = `${previousId}:${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; feedback?: InterviewFeedbackResponse; error?: boolean }>();
  const previous = loaded?.key === key ? loaded : undefined;
  useEffect(() => {
    let active = true;
    void interviewService.getSessionFeedback(previousId).then(feedback => { if (active) setLoaded({ key, feedback }); })
      .catch(() => { if (active) setLoaded({ key, error: true }); });
    return () => { active = false; };
  }, [previousId, key]);
  const format = (value: number | undefined) => value == null ? "—" : Number(value).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
  return <section className="interview-comparison" aria-labelledby="interview-comparison-title"><h2 id="interview-comparison-title">So sánh với lần luyện trước</h2>
    <p>Cùng cấu hình, câu hỏi có thể khác. Điểm số phản ánh từng buổi phỏng vấn và chỉ dùng để tham khảo tiến bộ.</p>
    {!previous && <p role="status">Đang tải kết quả trước…</p>}
    {previous?.error && <p role="status">Phiên trước chưa có điểm hoặc hiện chưa tải được kết quả. <button className="interview-action" onClick={() => setAttempt(value => value + 1)}>Thử tải lại so sánh</button></p>}
    {previous?.feedback && <div className="interview-comparison__scroll"><table><thead><tr><th scope="col">Tiêu chí</th><th scope="col">Lần trước</th><th scope="col">Lần này</th><th scope="col">Thay đổi</th></tr></thead><tbody>{dimensions.map(([field, label]) => {
      const before = previous.feedback?.[field]; const after = feedback[field];
      const delta = before != null && after != null ? Number(after) - Number(before) : null;
      return <tr key={field}><th scope="row">{label}</th><td>{format(before)}</td><td>{format(after)}</td><td className={delta === null || delta === 0 ? "" : delta > 0 ? "interview-score-up" : "interview-score-down"}>{delta === null ? "—" : `${delta > 0 ? "+" : ""}${format(delta)} điểm`}</td></tr>;
    })}</tbody></table></div>}
    <Link className="interview-back" to={`/interviews/review?id=${previousId}`}>Xem lại hội thoại của lần trước →</Link>
  </section>;
}
