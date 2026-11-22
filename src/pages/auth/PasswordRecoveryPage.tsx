import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Logo from "../../assets/LuyenLaDau-Logo.svg";
import { accountService } from "../../services/accountService";
import { useAuth } from "../../hooks/useAuth";
import { getApiErrorMessage } from "../../utils/apiError";
import { validateNewPassword } from "../../utils/passwordValidation";

export default function PasswordRecoveryPage({ mode }: { mode: "forgot" | "reset" }) {
  const location = useLocation(); const navigate = useNavigate();
  const { clearSession } = useAuth();
  const state = location.state as { recoveryEmail?: string; resendAvailableAt?: number; from?: string } | null;
  const [email, setEmail] = useState(state?.recoveryEmail || "");
  const [otp, setOtp] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false); const busy = useRef(false); const mounted = useRef(false);
  const [deadline, setDeadline] = useState(state?.resendAvailableAt || 0);
  const [now, setNow] = useState(() => Date.now());
  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (deadline <= Date.now()) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);
  const validEmail = () => {
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return true;
    setError("Vui lòng nhập email hợp lệ."); return false;
  };
  const sendCode = async () => {
    if (busy.current || remaining > 0 || !validEmail()) return;
    busy.current = true; setPending(true); setError(""); setNotice("");
    try {
      const normalized = email.trim().toLowerCase();
      const result = await accountService.forgot(normalized);
      if (!mounted.current) return;
      const resendAvailableAt = Date.now() + 60000;
      if (mode === "forgot") navigate("/reset-password", { state: { ...state, recoveryEmail: normalized, resendAvailableAt } });
      else { setOtp(""); setNotice(result); setDeadline(resendAvailableAt); setNow(Date.now()); }
    } catch (failure) { if (mounted.current) setError(getApiErrorMessage(failure, "Chưa thể gửi mã OTP. Vui lòng thử lại.")); }
    finally { busy.current = false; if (mounted.current) setPending(false); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (mode === "forgot") { await sendCode(); return; }
    if (busy.current) return;
    setError(""); setNotice(""); if (!validEmail()) return;
    if (!/^[0-9]{6}$/.test(otp)) { setError("Vui lòng nhập đủ 6 chữ số của mã OTP."); return; }
    const invalid = validateNewPassword(password);
    if (invalid) { setError(invalid); return; }
    if (password !== confirm) { setError("Mật khẩu xác nhận không khớp."); return; }
    busy.current = true; setPending(true);
    try {
      const result = await accountService.reset(email.trim().toLowerCase(), otp, password);
      if (!mounted.current) return;
      clearSession(); setSuccess(result); setOtp(""); setPassword(""); setConfirm(""); setNotice("");
    } catch (failure) { if (mounted.current) setError(getApiErrorMessage(failure, "Chưa thể đặt lại mật khẩu. Vui lòng thử lại.")); }
    finally { busy.current = false; if (mounted.current) setPending(false); }
  };
  if (mode === "reset" && !email) return <Navigate to="/forgot-password" replace state={state?.from ? { from: state.from } : undefined} />;
  return <div className="auth-card recovery-page">
    <header className="auth-card__header"><Link to="/" className="auth-card__brand" aria-label="Về trang chủ Luyện Là Đậu"><img src={Logo} alt="Logo Luyện Là Đậu" /><span>Luyện Là Đậu</span></Link><h1 className="auth-card__title">{mode === "forgot" ? "Quên mật khẩu" : "Đặt lại mật khẩu"}</h1></header>
    {success ? <p role="status" className="auth-notice auth-notice--success">{success}</p> : <form className="auth-card__form" onSubmit={submit} noValidate>
      <p className="auth-description">{mode === "forgot" ? "Nhập email của tài khoản để nhận mã OTP đặt lại mật khẩu." : "Nếu email thuộc tài khoản, bạn sẽ nhận được mã OTP gồm 6 số. Nhập mã và mật khẩu mới bên dưới. Mã có hiệu lực trong 10 phút; vui lòng kiểm tra cả thư rác."}</p>
      <Input id="recovery-email" label="Email" type="email" maxLength={255} autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); setOtp(""); }} disabled={pending || mode === "reset"} />
      {mode === "reset" && <>
        <Input id="recovery-otp" label="Mã OTP" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="Nhập 6 chữ số" value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} disabled={pending} className="tracking-[0.35em]" />
        <Input id="reset-password" label="Mật khẩu mới" type="password" autoComplete="new-password" maxLength={64} value={password} onChange={event => setPassword(event.target.value)} disabled={pending} />
        <p className="auth-card__password-hint">8–64 ký tự, gồm chữ hoa, chữ thường và số.</p>
        <Input id="reset-confirm" label="Xác nhận mật khẩu mới" type="password" autoComplete="new-password" maxLength={64} value={confirm} onChange={event => setConfirm(event.target.value)} disabled={pending} />
      </>}
      {notice && <p className="auth-notice auth-notice--success" role="status">{notice}</p>}
      {error && <p className="auth-notice auth-notice--error" role="alert">{error}</p>}
      <Button type="submit" fullWidth isLoading={pending}>{mode === "forgot" ? "Gửi mã OTP" : "Lưu mật khẩu mới"}</Button>
      {mode === "reset" && <Button type="button" variant="outlined" fullWidth disabled={pending || remaining > 0} onClick={() => { void sendCode(); }}>{remaining > 0 ? `Gửi lại mã sau ${remaining}s` : "Gửi lại mã OTP"}</Button>}
    </form>}
    <div className="auth-card__switch"><Link to="/login" state={state?.from ? { from: state.from } : undefined}>Về đăng nhập</Link>
      {mode === "reset" && !success && <Link to="/forgot-password" state={state?.from ? { from: state.from } : undefined}>Dùng email khác</Link>}
    </div>
  </div>;
}
