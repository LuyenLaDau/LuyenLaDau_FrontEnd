import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Logo from "../../assets/LuyenLaDau-Logo.svg";
import { accountService } from "../../services/accountService";
import authService from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { toUserProfile } from "../../utils/authMapper";
import { getApiErrorMessage } from "../../utils/apiError";
import { getAuthReturnPath } from "../../utils/authRedirect";

export default function VerifyEmailPage() {
  const location = useLocation(); const { user, syncUser, isAuthenticated } = useAuth();
  const state = location.state as { verificationEmail?: string; resendAvailableAt?: number } | null;
  const [email] = useState(state?.verificationEmail || user?.email || "");
  const [otp, setOtp] = useState(""); const [pending, setPending] = useState(false);
  const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [success, setSuccess] = useState("");
  const [deadline, setDeadline] = useState(state?.resendAvailableAt || 0); const [now, setNow] = useState(() => Date.now());
  const mounted = useRef(false); const busy = useRef(false);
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
  const resend = async () => {
    if (busy.current || remaining > 0 || !validEmail()) return;
    busy.current = true; setPending(true); setError(""); setNotice("");
    try {
      const result = await accountService.resendVerification(email.trim().toLowerCase());
      if (!mounted.current) return;
      setOtp(""); setNotice(result); setDeadline(Date.now() + 60000); setNow(Date.now());
    } catch (failure) { if (mounted.current) setError(getApiErrorMessage(failure, "Chưa thể gửi mã OTP. Vui lòng thử lại.")); }
    finally { busy.current = false; if (mounted.current) setPending(false); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (busy.current) return;
    setError(""); setNotice(""); if (!validEmail()) return;
    if (!/^[0-9]{6}$/.test(otp)) { setError("Vui lòng nhập đủ 6 chữ số của mã OTP."); return; }
    busy.current = true; setPending(true);
    try {
      const result = await accountService.verify(email.trim().toLowerCase(), otp);
      if (!mounted.current) return;
      setSuccess(result); setOtp("");
      if (isAuthenticated) {
        try {
          const profile = await authService.getCurrentUser();
          if (mounted.current) syncUser(toUserProfile(profile));
        } catch { /* The code has already been verified. */ }
      }
    } catch (failure) { if (mounted.current) setError(getApiErrorMessage(failure, "Chưa thể xác minh email. Vui lòng thử lại.")); }
    finally { busy.current = false; if (mounted.current) setPending(false); }
  };
  if (!email) return <Navigate to="/login" replace state={{ from: getAuthReturnPath(location.state) }} />;
  return <div className="auth-card recovery-page">
    <header className="auth-card__header"><Link to="/" className="auth-card__brand" aria-label="Về trang chủ Luyện Là Đậu"><img src={Logo} alt="Logo Luyện Là Đậu" /><span>Luyện Là Đậu</span></Link><h1 className="auth-card__title">Xác minh email</h1></header>
    {success ? <p role="status" className="auth-notice auth-notice--success">{success}</p> : <form className="auth-card__form" onSubmit={submit} noValidate>
      <p className="auth-description">Nhập mã OTP gồm 6 số được gửi đến email của bạn để hoàn tất xác minh. Mã có hiệu lực trong 10 phút; vui lòng kiểm tra cả thư rác.</p>
      <Input id="verification-email" label="Email" type="email" autoComplete="email" maxLength={255} value={email} disabled />
      <Input id="verification-otp" label="Mã OTP" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="Nhập 6 chữ số" value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} disabled={pending} className="tracking-[0.35em]" />
      {notice && <p role="status" className="auth-notice auth-notice--success">{notice}</p>}
      {error && <p role="alert" className="auth-notice auth-notice--error">{error}</p>}
      <Button type="submit" fullWidth isLoading={pending}>Xác minh email</Button>
      <Button type="button" variant="outlined" fullWidth disabled={pending || remaining > 0} onClick={() => { void resend(); }}>{remaining > 0 ? `Gửi lại mã sau ${remaining}s` : "Gửi lại mã OTP"}</Button>
    </form>}
    <div className="auth-card__switch"><Link to="/login" state={{ from: getAuthReturnPath(location.state), email: email.trim().toLowerCase() }}>{success ? "Đăng nhập" : "Về đăng nhập"}</Link>
      {isAuthenticated && user?.role !== "ADMIN" && <Link to="/profile">Về tài khoản</Link>}
    </div>
  </div>;
}
