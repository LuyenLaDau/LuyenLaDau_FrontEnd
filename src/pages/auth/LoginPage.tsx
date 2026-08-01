import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Input, Divider } from "../../components";
import { ROUTES } from "../../constants";
import { FcGoogle } from "react-icons/fc";

/**
 * LoginPage - REF: AUTH-01
 * Main authentication page for the "Luyện Là Đậu" platform.
 */
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {}
  );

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
      // TODO: Integrate with auth service
      console.log("Login:", { email, password });
      await new Promise((r) => setTimeout(r, 1500));
    } catch (err) {
      console.error("Login failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    // TODO: Integrate Google OAuth
    console.log("Google login clicked");
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* ── Header ── */}
        <header className="login-card__header">
          <h1 className="login-card__title">Luyện Là Đậu</h1>
          <p className="login-card__subtitle">Practice to Pass</p>
        </header>

        <div className="login-card__divider-top" />

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="login-card__form" noValidate>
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

        {/* ── Footer ── */}
        <footer className="login-card__footer">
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
