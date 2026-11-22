import { useEffect, useId, useRef, useState } from "react";
import { GoogleLogin, useGoogleOAuth } from "@react-oauth/google";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getApiErrorMessage } from "../../utils/apiError";
import type { AdminConfirmation } from "../../types/admin.types";
import "./AdminConsole.css";

function GoogleConfirmation({ onToken }: { onToken: (token: string) => void }) {
  const { clientId, scriptLoadedSuccessfully } = useGoogleOAuth();
  if (!clientId || !scriptLoadedSuccessfully) return <p>Google chưa sẵn sàng. Bạn có thể xác nhận bằng mật khẩu.</p>;
  return <GoogleLogin onSuccess={response => onToken(response.credential || "")} onError={() => onToken("")} auto_select={false} text="continue_with" />;
}

interface Props { title: string; description: string; confirmLabel: string; requireReason?: boolean; requireIdentity?: boolean;
  onClose: () => void; onConfirm: (confirmation: AdminConfirmation, reason: string) => Promise<void> }
export default function AdminActionModal({ title, description, confirmLabel, requireReason = false, requireIdentity = true, onClose, onConfirm }: Props) {
  const { user } = useAuth(); const titleId = useId(); const panel = useRef<HTMLDivElement>(null);
  const [password, setPassword] = useState(""); const [googleToken, setGoogleToken] = useState(""); const [reason, setReason] = useState("");
  const [error, setError] = useState(""); const [pending, setPending] = useState(false); const busy = useRef(false);
  useEffect(() => { const previous = document.activeElement as HTMLElement | null; panel.current?.focus(); return () => previous?.focus(); }, []);
  const submit = async () => {
    if (busy.current) return;
    if (requireReason && !reason.trim()) { setError("Vui lòng nhập lý do khóa tài khoản."); return; }
    if (requireIdentity && !password && !googleToken) { setError("Vui lòng xác nhận mật khẩu hoặc tài khoản Google."); return; }
    busy.current = true; setPending(true); setError("");
    try { await onConfirm({ ...(password ? { currentPassword: password } : {}), ...(googleToken ? { googleIdToken: googleToken } : {}) }, reason.trim()); }
    catch (failure) { setError(getApiErrorMessage(failure, "Chưa thực hiện được thao tác. Vui lòng kiểm tra và thử lại.")); }
    finally { busy.current = false; setPending(false); }
  };
  return <div className="admin-confirm-overlay"><div className="admin-confirm" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={event => {
    if (event.key === "Escape" && !pending) onClose();
    if (event.key === "Tab") {
      const nodes = [...(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]') || [])];
      const first = nodes[0], last = nodes.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { event.preventDefault(); first?.focus(); }
    }
  }}><h2 id={titleId}>{title}</h2><p>{description}</p>
    {requireReason && <label>Lý do khóa<textarea value={reason} onChange={event => setReason(event.target.value)} maxLength={500} disabled={pending} rows={3} /></label>}
    {requireIdentity && <><label>Mật khẩu quản trị hiện tại<input type="password" autoComplete="current-password" value={password} onChange={event => { setPassword(event.target.value); setGoogleToken(""); }} maxLength={128} disabled={pending} /></label>
      {(user?.googleLinked || user?.authProvider === "GOOGLE" || user?.authProvider === "BOTH") && !pending && <GoogleConfirmation onToken={token => { setGoogleToken(token); setPassword(""); }} />}
      {googleToken && <p role="status">Đã nhận xác nhận Google. Bấm nút bên dưới để thực hiện.</p>}
      {user?.hasPassword === false && <p>Bạn có thể xác nhận bằng Google đã liên kết hoặc <Link to="/forgot-password">thiết lập mật khẩu qua email</Link> rồi quay lại.</p>}
    </>}
    {error && <p className="admin-console__notice admin-console__notice--error" role="alert">{error}</p>}
    <div className="admin-confirm__footer"><button className="admin-button" disabled={pending} onClick={onClose}>Hủy</button><button className="admin-button admin-button--gold" disabled={pending} onClick={() => { void submit(); }}>{pending ? "Đang thực hiện…" : confirmLabel}</button></div>
  </div></div>;
}
