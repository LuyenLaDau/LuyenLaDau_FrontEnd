import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Input, Divider } from "../../components";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import { MOCK_CREDENTIALS } from "../../mockdata/auth";
import { FcGoogle } from "react-icons/fc";
import { FiInfo } from "react-icons/fi";

/**
 * LoginPage - REF: AUTH-01
 * Main authentication page for the "Luyện Là Đậu" platform.
 */
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>(
    {}
  );

  const { login } = useAuth();
  const navigate = useNavigate();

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsLoading(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        navigate(ROUTES.DASHBOARD);
      } else {
        setErrors({ general: result.error });
      }
    } catch (err) {
      console.error("Login failed:", err);
      setErrors({ general: "Đã xảy ra lỗi. Vui lòng thử lại." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = () => {
    setEmail(MOCK_CREDENTIALS.email);
    setPassword(MOCK_CREDENTIALS.password);
  };

  const handleGoogleLogin = () => {
    // TODO: Integrate Google OAuth
    console.log("Google login clicked");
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

        {/* ── Demo credentials hint ── */}
        <button
          type="button"
          onClick={handleDemoLogin}
          className="auth-demo-hint"
        >
          <FiInfo size={16} />
          <div className="auth-demo-hint__text">
            <span className="auth-demo-hint__title">Demo Account — Click để tự điền</span>
            <span className="auth-demo-hint__creds">
              {MOCK_CREDENTIALS.email} / {MOCK_CREDENTIALS.password}
            </span>
          </div>
        </button>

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

        {/* ── Social login ── */}
        <Divider text="Alternate Protocol" className="my-2" />

        <Button
          id="btn-google-login"
          type="button"
          variant="secondary"
          size="lg"
          fullWidth
          leftIcon={<FcGoogle size={20} />}
          onClick={handleGoogleLogin}
        >
          Continue with Google
        </Button>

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
