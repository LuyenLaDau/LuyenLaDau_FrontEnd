import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Input, Divider } from "../../components";
import { ROUTES } from "../../constants";
import { FcGoogle } from "react-icons/fc";

/**
 * RegisterPage - REF: AUTH-02
 * Account creation page for the "Luyện Là Đậu" platform.
 */
export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const validate = (): boolean => {
    const newErrors: typeof errors = {};

    if (!fullName.trim()) {
      newErrors.fullName = "Vui lòng nhập họ tên";
    } else if (fullName.trim().length < 2) {
      newErrors.fullName = "Họ tên tối thiểu 2 ký tự";
    }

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

    if (!confirmPassword.trim()) {
      newErrors.confirmPassword = "Vui lòng xác nhận mật khẩu";
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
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
      console.log("Register:", { fullName, email, password });
      await new Promise((r) => setTimeout(r, 1500));
    } catch (err) {
      console.error("Register failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleRegister = () => {
    // TODO: Integrate Google OAuth
    console.log("Google register clicked");
  };

  return (
    <div className="register-page">
      <div className="auth-card">
        {/* ── Header ── */}
        <header className="auth-card__header">
          <h1 className="auth-card__title">Luyện Là Đậu</h1>
          <p className="auth-card__subtitle">Create Your Account</p>
        </header>

        <div className="auth-card__divider-top" />

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="auth-card__form" noValidate>
          <Input
            id="register-fullname"
            label="Candidate Name"
            type="text"
            placeholder="Nguyễn Văn A"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
            autoComplete="name"
            autoFocus
          />

          <Input
            id="register-email"
            label="Candidate Email"
            type="email"
            placeholder="identifier@domain.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            autoComplete="email"
          />

          <Input
            id="register-password"
            label="Access Key"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            autoComplete="new-password"
            rightElement={
              <span className="font-label text-xs font-medium uppercase tracking-widest text-neutral-400">
                Min 6 chars
              </span>
            }
          />

          <Input
            id="register-confirm-password"
            label="Confirm Key"
            type="password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />

          <Button
            id="btn-register"
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isLoading}
          >
            Initialize Account
          </Button>
        </form>

        {/* ── Social register ── */}
        <Divider text="Alternate Protocol" className="my-2" />

        <Button
          id="btn-google-register"
          type="button"
          variant="secondary"
          size="lg"
          fullWidth
          leftIcon={<FcGoogle size={20} />}
          onClick={handleGoogleRegister}
        >
          Continue with Google
        </Button>

        {/* ── Navigate to login ── */}
        <div className="auth-card__switch">
          <span className="font-label text-xs uppercase tracking-widest text-neutral-400">
            Existing account?
          </span>
          <Link
            to={ROUTES.LOGIN}
            className="font-label text-xs font-semibold uppercase tracking-widest text-secondary hover:text-secondary-600 transition-colors"
          >
            Authenticate →
          </Link>
        </div>

        {/* ── Footer ── */}
        <footer className="auth-card__footer">
          <span className="font-label text-xs uppercase tracking-widest text-neutral-400">
            Account Registry
          </span>
          <span className="font-label text-xs uppercase tracking-widest text-neutral-400">
            v1.0
          </span>
        </footer>
      </div>
    </div>
  );
}
