import { type FormEvent, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Button, Input, Divider } from "../../components";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";

/**
 * LoginPage - REF: AUTH-01
 * Main authentication page for the "Luyện Là Đậu" platform.
 * Supports email/password login AND Google OAuth.
 */
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>(
    {}
  );

  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect destination: original page the user tried to access, or dashboard
  const redirectTo = (location.state as { from?: string })?.from || ROUTES.DASHBOARD;

  const validate = (): boolean => {
    const newErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      newErrors.email = "Vui lòng nhập email";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Email không hợp lệ";
    }

    if (!password.trim()) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    } else if (password.length < 6) {
      newErrors.password = "Mật khẩu tối thiểu 6 ký tự";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Map backend error messages (English) to Vietnamese for user display.
   */
  const mapBackendError = (message: string): string => {
    const errorMap: Record<string, string> = {
      "Invalid email or password": "Email hoặc mật khẩu không đúng",
      "This account uses Google login. Please sign in with Google.":
        "Tài khoản này sử dụng đăng nhập Google. Vui lòng đăng nhập bằng Google.",
    };
    return errorMap[message] || message;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsLoading(true);
    setErrors({});
    try {
      const result = await login(email.trim(), password);
      if (result.success) {
        navigate(redirectTo);
      } else {
        setErrors({ general: mapBackendError(result.error || "Đăng nhập thất bại") });
      }
    } catch (err) {
      console.error("Login failed:", err);
      setErrors({ general: "Đã xảy ra lỗi. Vui lòng thử lại." });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Google OAuth — GoogleLogin component returns credential (= Google ID Token JWT).
   * This is exactly what backend POST /auth/google expects as { idToken }.
   */
  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    const idToken = credentialResponse.credential;
    if (!idToken) {
      setErrors({ general: "Không nhận được token từ Google." });
      return;
    }

    setIsLoading(true);
    setErrors({});
    try {
      const result = await googleLogin(idToken);
      if (result.success) {
        navigate(redirectTo);
      } else {
        setErrors({ general: result.error });
      }
    } catch {
      setErrors({ general: "Đăng nhập Google thất bại. Vui lòng thử lại." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleError = () => {
    setErrors({ general: "Đăng nhập Google thất bại." });
  };

  return (
    <div className="login-page">
      <div className="auth-card">
        {/* ── Header ── */}
        <header className="auth-card__header">
          <h1 className="auth-card__title">Luyện Là Đậu</h1>
          <p className="auth-card__subtitle">Practice to Pass</p>
        </header>

        <div className="auth-card__divider-top" />

        {/* ── General error ── */}
        {errors.general && (
          <p className="font-body text-sm text-error text-center mb-4">
            {errors.general}
          </p>
        )}

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="auth-card__form" noValidate>
          <Input
            id="login-email"
            label="Candidate Email"
            type="email"
            placeholder="identifier@domain.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            autoComplete="email"
            autoFocus
          />

          <Input
            id="login-password"
            label="Access Key"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            autoComplete="current-password"
            rightElement={
              <Link
                to={ROUTES.FORGOT_PASSWORD}
                className="font-label text-xs font-semibold uppercase tracking-widest text-primary hover:text-secondary transition-colors"
              >
                Reset
              </Link>
            }
          />

          <Button
            id="btn-authenticate"
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isLoading}
          >
            Authenticate
          </Button>
        </form>

        {/* ── Social login — Google OAuth ── */}
        <Divider text="Alternate Protocol" className="my-2" />

        <div className="auth-card__google-btn">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            theme="outline"
            size="large"
            width="100%"
            text="continue_with"
            shape="rectangular"
          />
        </div>

        {/* ── Navigate to register ── */}
        <div className="auth-card__switch">
          <span className="font-label text-xs uppercase tracking-widest text-neutral-400">
            New candidate?
          </span>
          <Link
            to={ROUTES.REGISTER}
            className="font-label text-xs font-semibold uppercase tracking-widest text-secondary hover:text-secondary-600 transition-colors"
          >
            Create Account →
          </Link>
        </div>

        {/* ── Footer ── */}
        <footer className="auth-card__footer">
          <span className="font-label text-xs uppercase tracking-widest text-neutral-400">
            Session Access
          </span>
          <span className="font-label text-xs uppercase tracking-widest text-neutral-400">
            v1.0
          </span>
        </footer>
      </div>
    </div>
  );
}
