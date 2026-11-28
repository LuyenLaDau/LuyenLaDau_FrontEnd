import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { useAuth } from "../../hooks/useAuth";
import { accountService, type AccountProfile } from "../../services/accountService";
import { getApiErrorMessage } from "../../utils/apiError";
import { validateNewPassword } from "../../utils/passwordValidation";
import { ROUTES } from "../../constants";
import "./AccountPage.css";
import "../../styles/workspaces.css";

export default function AccountPage() {
  const { user } = useAuth();
  if (user?.role === "ADMIN") return <Navigate to={ROUTES.ADMIN} replace />;
  return <AccountSettings />;
}

function AccountSettings() {
  const { applySession, syncUser, clearSession } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<AccountProfile>(); const [attempt, setAttempt] = useState(0);
  const [username, setUsername] = useState(""); const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState(""); const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [pending, setPending] = useState(false); const busy = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    void accountService.get(controller.signal).then(data => { if (!controller.signal.aborted) { setProfile(data); setUsername(data.username); setError(""); } })
      .catch(failure => { if (!controller.signal.aborted) setError(getApiErrorMessage(failure, "Không tải được tài khoản.")); });
    return () => controller.abort();
  }, [attempt]);
  const reload = async () => { const value = await accountService.get(); setProfile(value); syncUser(value); };
  const run = async (action: () => Promise<string>) => {
    if (busy.current) return; busy.current = true; setPending(true); setError(""); setMessage("");
    try { setMessage(await action()); } catch (failure) { setError(getApiErrorMessage(failure, "Chưa thực hiện được yêu cầu. Vui lòng thử lại.")); }
    finally { busy.current = false; setPending(false); }
  };
  const update = (event: FormEvent) => {
    event.preventDefault(); const value = username.trim();
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(value)) { setError("Tên đăng nhập gồm 3–50 chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang."); return; }
    void run(async () => { await accountService.update(value); await reload(); return "Đã cập nhật thông tin tài khoản."; });
  };
  const changePassword = (event: FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    const hasPassword = profile.hasPassword;
    const invalid = validateNewPassword(nextPassword);
    if ((hasPassword && !currentPassword) || invalid || nextPassword !== confirmation) { setError(hasPassword && !currentPassword ? "Vui lòng nhập mật khẩu hiện tại." : invalid || "Mật khẩu xác nhận không khớp."); return; }
    void run(async () => {
      applySession(await accountService.changePassword(hasPassword ? currentPassword : undefined, nextPassword)); setCurrentPassword(""); setNextPassword(""); setConfirmation("");
      await reload(); return `${hasPassword ? "Đã đổi mật khẩu." : "Đã thiết lập mật khẩu."} Các phiên đăng nhập khác đã được kết thúc.`;
    });
  };
  return <div className="account-page practice-workspace">
    <header className="account-page__header"><Link to="/dashboard" className="account-page__back">← Về trang tổng quan</Link><h1>Tài khoản và bảo mật</h1><p>Quản lý thông tin và cách đăng nhập của bạn.</p></header>
    {error && <p className="auth-notice auth-notice--error" role="alert">{error}</p>}
    {message && <p className="auth-notice auth-notice--success" role="status">{message}</p>}
    {!profile ? error ? <Button onClick={() => setAttempt(value => value + 1)}>Thử lại</Button> : <p role="status">Đang tải tài khoản...</p> : <div className="account-page__grid">
      <section className="account-card"><h2>Thông tin tài khoản</h2>
        <form onSubmit={update} noValidate><Input id="account-username" label="Tên đăng nhập" value={username} maxLength={50} onChange={event => setUsername(event.target.value)} disabled={pending} />
          <Input id="account-email" label="Email" value={profile.email} disabled />
          <p>Bạn có thể dùng email hoặc tên đăng nhập này cùng mật khẩu để đăng nhập. Tên đăng nhập là duy nhất, không phân biệt chữ hoa/thường.</p>
          <p className={`account-card__status account-card__status--${profile.emailVerified ? "verified" : "unverified"}`}>{profile.emailVerified ? "Email đã xác minh" : "Email chưa xác minh"}</p>
          <Button type="submit" disabled={pending}>Lưu thông tin</Button></form>
        {!profile.emailVerified && <Button variant="outlined" disabled={pending || !profile.emailDeliveryAvailable} onClick={() => { void run(async () => {
          const result = await accountService.requestVerification();
          navigate("/verify-email", { state: { verificationEmail: profile.email, resendAvailableAt: Date.now() + 60000, from: "/profile" } });
          return result;
        }); }}>Nhận OTP xác minh email</Button>}
      </section>
      <section className="account-card"><h2>{profile.hasPassword ? "Đổi mật khẩu" : "Thiết lập mật khẩu"}</h2>
        {!profile.hasPassword && <p>Bạn đang đăng nhập bằng Google và chưa có mật khẩu. Tên đăng nhập đã được tạo tự động; bạn có thể đổi ở phần Thông tin tài khoản. Thiết lập mật khẩu để đăng nhập bằng email hoặc tên đăng nhập.</p>}
        <form onSubmit={changePassword} noValidate>
          {profile.hasPassword && <>
          <Input id="current-password" label="Mật khẩu hiện tại" type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} maxLength={128} disabled={pending} />
          <Link to="/forgot-password" className="auth-forgot-link">Quên mật khẩu hiện tại?</Link>
          </>}
          <Input id="new-password" label="Mật khẩu mới" type="password" autoComplete="new-password" value={nextPassword} onChange={event => setNextPassword(event.target.value)} maxLength={64} disabled={pending} />
          <p className="auth-card__password-hint">8–64 ký tự, gồm chữ hoa, chữ thường và số.</p>
          <Input id="confirm-new-password" label="Xác nhận mật khẩu mới" type="password" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} maxLength={64} disabled={pending} />
          <Button type="submit" disabled={pending}>{profile.hasPassword ? "Đổi mật khẩu" : "Thiết lập mật khẩu"}</Button>
        </form>
      </section>
      <section className="account-card account-card--sessions"><h2>Phiên đăng nhập</h2><p>Kết thúc mọi phiên đăng nhập, gồm phiên hiện tại, nếu bạn đã dùng máy lạ hoặc nghi ngờ có người khác truy cập.</p>
        <Button variant="outlined" disabled={pending} onClick={() => { void run(async () => { await accountService.logoutAll(); clearSession(); navigate("/login", { replace: true }); return "Đã đăng xuất tất cả các phiên."; }); }}>Đăng xuất tất cả các phiên</Button>
      </section>
      {!profile.emailDeliveryAvailable && <p className="auth-notice" role="status">Chức năng gửi email hiện chưa sẵn sàng. Bạn vẫn có thể cập nhật thông tin và dùng các cách đăng nhập đã thiết lập.</p>}
    </div>}
  </div>;
}
