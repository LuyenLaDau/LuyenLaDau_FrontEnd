import type { CvStructuredData, CvAnnotation } from "../../services/cvEvaluationService";
import "./StructuredCvPreview.css";

export default function StructuredCvPreview({ cv, annotations = [] }: { cv?: CvStructuredData | null; annotations?: CvAnnotation[] }) {
  if (!cv) return <p className="structured-cv__empty">Chưa lưu được bản gốc hoặc nội dung CV của lần đánh giá này. Vui lòng tải CV lên lại.</p>;
  const education = cv.education_list?.length ? cv.education_list : cv.education ? [cv.education] : [];
  return <article className="structured-cv">
    <p className="structured-cv__notice">Nội dung CV đã trích xuất; bố cục có thể khác bản gốc.</p>
    <h2>{cv.candidate?.name || "CV ứng viên"}</h2>
    <p>{[cv.candidate?.email, cv.candidate?.phone, cv.candidate?.location].filter(Boolean).join(" · ")}</p>
    {cv.summary_text && <p className="structured-cv__summary">{cv.summary_text}</p>}
    <section><h3>Kỹ năng</h3><p>{(cv.skills || cv.extracted_skills || []).join(", ") || "Chưa có thông tin kỹ năng."}</p></section>
    {(cv.experience || []).map((job, i) => <section key={i}>
      <h3>{job.title} · {job.company}</h3><p>{job.period}</p>
      <ul>{(job.bullets || []).map(bullet => <li key={bullet.id}>{bullet.text}</li>)}</ul>
    </section>)}
    {(cv.projects || []).map((project, i) => <section key={i}>
      <h3>{project.title}</h3><p>{project.description}</p><p>{project.stack}</p>
      <ul>{project.bullets?.map(bullet => <li key={bullet.id}>{bullet.text}</li>)}</ul>
    </section>)}
    {education.map((entry, i) => <section key={i}><h3>{entry.school}</h3><p>{entry.degree} · {entry.period}</p><p>{entry.details}</p></section>)}
    {cv.certifications?.map((entry, i) => <p className="structured-cv__certification" key={i}>{entry.name} · {entry.issuer} · {entry.period}</p>)}
    {annotations.length > 0 && <section><h3>Nhận xét theo nội dung</h3>{annotations.map((note, i) =>
      <blockquote key={i}><strong>{note.targetPhrase || note.target_phrase}</strong><p>{note.comment}</p>
        {(note.replacementText || note.replacement_text) && <p>Gợi ý: {note.replacementText || note.replacement_text}</p>}</blockquote>)}</section>}
  </article>;
}
