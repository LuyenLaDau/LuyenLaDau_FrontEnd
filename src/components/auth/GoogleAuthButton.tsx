import { useCallback, useRef, useState, type FormEvent } from "react";
import { GoogleLogin, useGoogleOAuth, type CredentialResponse } from "@react-oauth/google";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Divider from "../ui/Divider";

export default function GoogleAuthButton({ redirectTo, disabled = false }: { redirectTo: string; disabled?: boolean }) {
  const { clientId, scriptLoadedSuccessfully } = useGoogleOAuth();
  const { googleLogin } = useAuth();
  const navigate = useNavigate();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const [buttonWidth, setButtonWidth] = useState<number>();
  const measureButton = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const measure = () => {
      const width = Math.floor(node.getBoundingClientRect().width);
      if (width > 0) setButtonWidth(Math.min(width, 400));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const authenticate = async (credential: string, currentPassword?: string) => {
    if (busy.current || disabled) return;
    busy.current = true; setPending(true); setError("");
    try {
      const result = await googleLogin(credential, currentPassword);
      if (result.success) { setToken(""); setPassword(""); navigate(redirectTo); }
      else if (result.code === 1013) { setToken(credential); setPassword(""); }
      else { setError(result.code === 1004 ? "Mật khẩu không đúng. Vui lòng thử lại." : result.code === 1008 ? "Chưa xác nhận được tài khoản Google. Vui lòng chọn lại." : result.error || "Không thể đăng nhập bằng Google. Vui lòng thử lại.");
        if (result.code === 1008 || result.code === 1014) { setToken(""); setPassword(""); } }
    } finally { busy.current = false; setPending(false); }
  };
  const received = ({ credential }: CredentialResponse) => {
    if (credential) void authenticate(credential); else setError("Không thể xác nhận tài khoản Google. Vui lòng thử lại.");
  };
  const confirm = (event: FormEvent) => {
    event.preventDefault(); if (!password) { setError("Vui lòng nhập mật khẩu hiện tại."); return; }
    void authenticate(token, password);
  };
  if (!clientId.trim() || !scriptLoadedSuccessfully) return null;
  return <section className="auth-google" aria-label="Đăng nhập Google">
    <Divider text="Hoặc" className="my-2" />
    {token ? <form onSubmit={confirm} noValidate className="auth-google__link-form">
      <h2>Xác nhận liên kết Google</h2><p>Email này đã có tài khoản. Nhập mật khẩu hiện tại để dùng cả hai cách đăng nhập và giữ lịch sử của bạn.</p>
      <Input id="google-link-password" label="Mật khẩu hiện tại" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} disabled={pending} maxLength={128} />
      <Button type="submit" fullWidth isLoading={pending} disabled={disabled}>Xác nhận liên kết</Button>
      <Link to="/forgot-password" state={{ from: redirectTo }} className="auth-forgot-link">Quên mật khẩu?</Link>
      <button className="auth-google__cancel" type="button" disabled={pending} onClick={() => { setToken(""); setPassword(""); setError(""); }}>Huỷ liên kết</button>
    </form> : <div ref={measureButton} className={`auth-card__google-btn ${pending || disabled ? "auth-google--disabled" : ""}`} aria-disabled={pending || disabled}>
      {buttonWidth ? <GoogleLogin onSuccess={received} onError={() => setError("Đăng nhập Google thất bại. Vui lòng thử lại.")} width={buttonWidth} theme="outline" size="large" text="continue_with" shape="rectangular" /> : null}
    </div>}
    {pending && <p role="status" className="auth-card__password-hint">Đang xác nhận tài khoản...</p>}
    {error && <p role="alert" className="auth-google__error">{error}</p>}
  </section>;
}
