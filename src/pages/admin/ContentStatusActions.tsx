import { useState } from "react";
import adminService from "../../services/adminService";
import type { ContentStatus } from "../../types/admin.types";
import AdminActionModal from "./AdminActionModal";
import "./AdminConsole.css";

const contentStatusLabels: Record<ContentStatus, string> = { DRAFT: "Bản nháp", PUBLISHED: "Đã xuất bản", ARCHIVED: "Đã lưu trữ" };
export default function ContentStatusActions({ kind, id, title, status = "PUBLISHED", version = 0, onChanged }: {
  kind: "problems" | "question-bank"; id: string | number; title: string; status?: ContentStatus; version?: number; onChanged: () => void;
}) {
  const [next, setNext] = useState<ContentStatus | null>(null);
  const requested: ContentStatus = status === "DRAFT" ? "PUBLISHED" : "DRAFT";
  const label = status === "DRAFT" ? "Xuất bản" : status === "ARCHIVED" ? "Khôi phục bản nháp" : "Chuyển về nháp";
  return <><span className={`admin-tag ${status === "PUBLISHED" ? "admin-tag--good" : "admin-tag--warning"}`}>{contentStatusLabels[status]}</span>
    <button className="admin-button" onClick={() => setNext(requested)}>{label}</button>
    {next && <AdminActionModal title={`Xác nhận ${label.toLocaleLowerCase("vi-VN")}`} description={`${title}. ${next === "PUBLISHED" ? "Nội dung sẽ xuất hiện trong danh sách luyện tập của người dùng." : "Nội dung sẽ được ẩn khỏi danh sách luyện tập. Lịch sử đã lưu được giữ nguyên."}`} confirmLabel={label} requireIdentity={false} onClose={() => setNext(null)} onConfirm={async () => { await adminService.setContentStatus(kind, id, next, version); setNext(null); onChanged(); }} />}
  </>;
}
