import { type FormEvent, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button, Input } from "../../components";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import { getAuthReturnPath } from "../../utils/authRedirect";
import Logo from "../../assets/LuyenLaDau-Logo.svg";

/**
 * LoginPage - REF: AUTH-01
 * Main authentication page for the "Luyện Là Đậu" platform.
 * Supports email or username with a password, and Google OAuth.
 */
export default function LoginPage() {
  const location = useLocation();
  const [identifier, setIdentifier] = useState((location.state as { email?: string } | null)?.email || "");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string; general?: string }>(
    {}
  );

  const { login } = useAuth();
  const navigate = useNavigate();

  // Redirect destination: original page the user tried to access, or dashboard
  const redirectTo = getAuthReturnPath(location.state);

  const validate = (): boolean => {
    const newErrors: { identifier?: string; password?: string } = {};

    const value = identifier.trim();
    if (!value) {
      newErrors.identifier = "Vui lòng nhập email hoặc tên đăng nhập";
    } else if (value.includes("@") ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : !/^[a-zA-Z0-9._-]{3,50}$/.test(value)) {
      newErrors.identifier = "Email hoặc tên đăng nhập không hợp lệ";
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
      "Invalid email or password": "Email, tên đăng nhập hoặc mật khẩu không đúng.",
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
      const result = await login(identifier.trim(), password);
      if (result.success) {
        navigate(redirectTo);
      } else if (result.code === 1024) {
        setPassword("");
        navigate("/verify-email", { state: { verificationEmail: result.email || (identifier.includes("@") ? identifier.trim().toLowerCase() : ""), from: redirectTo } });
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

  return (
    <div className="login-page">
      <div className="auth-card motion-enter">
        {/* ── Header ── */}
        <header className="auth-card__header">
          <Link to={ROUTES.HOME} viewTransition className="auth-card__brand" aria-label="Về trang chủ Luyện Là Đậu" title="Về trang chủ">
            <img src={Logo} alt="Logo Luyện Là Đậu" /><span>Luyện Là Đậu</span>
          </Link>
          <h1 className="auth-card__title">Đăng nhập</h1>
        </header>

        {/* ── General error ── */}
        {errors.general && (
          <p role="alert" className="font-body text-base text-error text-center mb-4 motion-enter-subtle">
            {errors.general}
          </p>
        )}

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="auth-card__form" noValidate>
          <Input
            id="login-identifier"
            label="Email hoặc tên đăng nhập"
            type="text"
            placeholder="Email hoặc tên đăng nhập"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            error={errors.identifier}
            aria-invalid={!!errors.identifier}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={255}
            autoFocus
          />

          <Input
            id="login-password"
            label="Mật khẩu"
            type="password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            autoComplete="current-password"
            rightElement={<Link to="/forgot-password" viewTransition state={{ from: redirectTo }} className="auth-forgot-link">Quên mật khẩu?</Link>}
          />

          <Button
            id="btn-authenticate"
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isLoading}
          >
            {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
          </Button>
        </form>

        <GoogleAuthButton redirectTo={redirectTo} disabled={isLoading} />

        {/* ── Navigate to register ── */}
        <div className="auth-card__switch">
          <span className="font-body text-base text-neutral-400">
            Chưa có tài khoản?
          </span>
          <Link
            to={ROUTES.REGISTER}
            viewTransition
            state={{ from: redirectTo }}
            className="font-body text-base font-semibold text-secondary hover:text-secondary-600 transition-colors"
          >
            Đăng ký
          </Link>
        </div>

      </div>
    </div>
  );
}
