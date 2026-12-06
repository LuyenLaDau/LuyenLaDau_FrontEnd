import { type FormEvent, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button, Input } from "../../components";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";
import { validateNewPassword } from "../../utils/passwordValidation";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import { getAuthReturnPath } from "../../utils/authRedirect";
import Logo from "../../assets/LuyenLaDau-Logo.svg";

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

  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = getAuthReturnPath(location.state);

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

    const passwordError = password ? validateNewPassword(password) : "Vui lòng nhập mật khẩu";
    if (passwordError) newErrors.password = passwordError;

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
        setPassword(""); setConfirmPassword("");
        navigate("/verify-email", { state: { verificationEmail: result.email || email.trim().toLowerCase(), from: redirectTo, resendAvailableAt: Date.now() + 60000 } });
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

  return (
    <div className="register-page">
      <div className="auth-card motion-enter">
        {/* ── Header ── */}
        <header className="auth-card__header">
          <Link to={ROUTES.HOME} viewTransition className="auth-card__brand" aria-label="Về trang chủ Luyện Là Đậu" title="Về trang chủ">
            <img src={Logo} alt="Logo Luyện Là Đậu" /><span>Luyện Là Đậu</span>
          </Link>
          <h1 className="auth-card__title">Đăng ký</h1>
        </header>
        <p className="auth-description">Sau khi đăng ký, nhập mã OTP gửi đến email để xác minh tài khoản trước khi đăng nhập.</p>

        {/* ── General error ── */}
        {errors.general && (
          <p role="alert" className="font-body text-base text-error text-center mb-4 motion-enter-subtle">
            {errors.general}
          </p>
        )}

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="auth-card__form" noValidate>
          <Input
            id="register-username"
            label="Tên đăng nhập"
            type="text"
            placeholder="Tên đăng nhập"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            error={errors.username}
            autoComplete="username"
            maxLength={50}
            autoFocus
          />

          <Input
            id="register-email"
            label="Email"
            type="email"
            placeholder="ban@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            autoComplete="email"
            maxLength={255}
          />

          <div><Input
            id="register-password"
            label="Mật khẩu"
            type="password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            autoComplete="new-password"
            maxLength={64}
            aria-describedby="register-password-hint"
          />
            <p className="auth-card__password-hint" id="register-password-hint">8–64 ký tự, gồm chữ hoa, chữ thường và số.</p>
          </div>

          <Input
            id="register-confirm-password"
            label="Xác nhận mật khẩu"
            type="password"
            placeholder="Nhập lại mật khẩu"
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
            {isLoading ? "Đang đăng ký..." : "Đăng ký"}
          </Button>
        </form>

        <GoogleAuthButton redirectTo={redirectTo} disabled={isLoading} />

        {/* ── Navigate to login ── */}
        <div className="auth-card__switch">
          <span className="font-body text-base text-neutral-400">
            Đã có tài khoản?
          </span>
          <Link
            to={ROUTES.LOGIN}
            viewTransition
            state={{ from: redirectTo }}
            className="font-body text-base font-semibold text-secondary hover:text-secondary-600 transition-colors"
          >
            Đăng nhập
          </Link>
        </div>

      </div>
    </div>
  );
}
