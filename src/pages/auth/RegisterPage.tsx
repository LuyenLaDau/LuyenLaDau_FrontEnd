import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Button, Input, Divider } from "../../components";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";

/**
 * RegisterPage - REF: AUTH-02
 * Account creation page for the "Luyện Là Đậu" platform.
 * Supports email/password registration AND Google OAuth.
 * Backend expects: { username, email, password }
 */
export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{
    username?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    general?: string;
  }>({});

  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();

  const validate = (): boolean => {
    const newErrors: typeof errors = {};

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    // Username: required, 3-50 chars, only letters/numbers/dots/underscores/hyphens
    if (!trimmedUsername) {
      newErrors.username = "Vui lòng nhập tên đăng nhập";
    } else if (trimmedUsername.length < 3 || trimmedUsername.length > 50) {
      newErrors.username = "Tên đăng nhập phải từ 3 đến 50 ký tự";
    } else if (!/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) {
      newErrors.username =
        "Tên đăng nhập chỉ được chứa chữ cái, số, dấu chấm, gạch dưới và gạch ngang";
    }

    // Email: required, valid format, max 255 chars
    if (!trimmedEmail) {
      newErrors.email = "Vui lòng nhập email";
    } else if (trimmedEmail.length > 255) {
      newErrors.email = "Email không được vượt quá 255 ký tự";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = "Email không hợp lệ";
    }

    // Password: required, 6-128 chars, must contain uppercase + lowercase + digit
    if (!password) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    } else if (password.length < 6 || password.length > 128) {
      newErrors.password = "Mật khẩu phải từ 6 đến 128 ký tự";
    } else if (!/(?=.*[a-z])/.test(password)) {
      newErrors.password = "Mật khẩu phải chứa ít nhất một chữ thường";
    } else if (!/(?=.*[A-Z])/.test(password)) {
      newErrors.password = "Mật khẩu phải chứa ít nhất một chữ hoa";
    } else if (!/(?=.*\d)/.test(password)) {
      newErrors.password = "Mật khẩu phải chứa ít nhất một chữ số";
    }

    // Confirm password
    if (!confirmPassword) {
      newErrors.confirmPassword = "Vui lòng xác nhận mật khẩu";
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Map backend error messages (English) to Vietnamese for user display.
   */
  const mapBackendError = (message: string): string => {
    const errorMap: Record<string, string> = {
      "Email already registered": "Email này đã được đăng ký",
      "Username already taken": "Tên đăng nhập đã tồn tại",
      "This email is already registered via Google. Please sign in with Google or use a different email.":
        "Email này đã được đăng ký qua Google. Vui lòng đăng nhập bằng Google hoặc sử dụng email khác.",
      "Username is required": "Vui lòng nhập tên đăng nhập",
      "Username must be between 3 and 50 characters": "Tên đăng nhập phải từ 3 đến 50 ký tự",
      "Username can only contain letters, numbers, dots, underscores, and hyphens":
        "Tên đăng nhập chỉ được chứa chữ cái, số, dấu chấm, gạch dưới và gạch ngang",
      "Email is required": "Vui lòng nhập email",
      "Invalid email format": "Email không hợp lệ",
      "Email must not exceed 255 characters": "Email không được vượt quá 255 ký tự",
      "Password is required": "Vui lòng nhập mật khẩu",
      "Password must be between 6 and 128 characters": "Mật khẩu phải từ 6 đến 128 ký tự",
      "Password must contain at least one uppercase letter, one lowercase letter, and one digit":
        "Mật khẩu phải chứa ít nhất một chữ hoa, một chữ thường và một chữ số",
    };
    return errorMap[message] || message;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsLoading(true);
    setErrors({});
    try {
      // Trim fields before sending to backend
      const result = await register(username.trim(), email.trim(), password);
      if (result.success) {
        navigate(ROUTES.DASHBOARD);
      } else {
        setErrors({ general: mapBackendError(result.error || "Đăng ký thất bại") });
      }
    } catch (err) {
      console.error("Register failed:", err);
      setErrors({ general: "Đã xảy ra lỗi. Vui lòng thử lại." });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Google OAuth — GoogleLogin component returns credential (= Google ID Token JWT).
   * Backend POST /auth/google auto-registers if user doesn't exist.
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
        navigate(ROUTES.DASHBOARD);
      } else {
        setErrors({ general: result.error });
      }
    } catch {
      setErrors({ general: "Đăng ký Google thất bại. Vui lòng thử lại." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleError = () => {
    setErrors({ general: "Đăng ký Google thất bại." });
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

        {/* ── General error ── */}
        {errors.general && (
          <p className="font-body text-sm text-error text-center mb-4">
            {errors.general}
          </p>
        )}

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="auth-card__form" noValidate>
          <Input
            id="register-username"
            label="Username"
            type="text"
            placeholder="johndoe"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            error={errors.username}
            autoComplete="username"
            maxLength={50}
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
            maxLength={255}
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
            maxLength={128}
            rightElement={
              <span className="font-label text-xs font-medium uppercase tracking-widest text-neutral-400">
                A-Z, a-z, 0-9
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

        {/* ── Social register — Google OAuth ── */}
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
