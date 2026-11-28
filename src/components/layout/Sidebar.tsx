import { Link, NavLink, useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import Logo from "../../assets/LuyenLaDau-Logo.svg";
import "./Sidebar.css";
import {
  FiGrid,
  FiMessageSquare,
  FiClipboard,
  FiBook,
  FiCode,
  FiLogOut,
  FiUsers,
  FiUser,
  FiSettings,
  FiActivity,
  FiMail,
  FiCpu,
} from "react-icons/fi";

const navItems = [
  { label: "Dashboard", icon: FiGrid, path: ROUTES.DASHBOARD },
  { label: "Đánh giá CV", icon: FiClipboard, path: ROUTES.RUBRICS },
  { label: "Mock Interview", icon: FiMessageSquare, path: "/interviews" },
  { label: "Luyện lập trình", icon: FiCode, path: ROUTES.LIVE_CODING },
  { label: "Ngân hàng câu hỏi", icon: FiBook, path: "/library" },
];

const adminItems = [
  { label: "Tổng quan quản trị", icon: FiGrid, path: ROUTES.ADMIN },
  { label: "Quản lý người dùng", icon: FiUsers, path: ROUTES.ADMIN_USERS },
  { label: "Quản lý bài tập", icon: FiCode, path: ROUTES.ADMIN_PROBLEMS },
  { label: "Quản lý câu hỏi", icon: FiBook, path: ROUTES.ADMIN_QUESTIONS },
  { label: "Quản lý AI", icon: FiCpu, path: ROUTES.ADMIN_AI },
  { label: "Nhật ký hoạt động", icon: FiActivity, path: ROUTES.ADMIN_AUDIT },
  { label: "Hàng đợi email", icon: FiMail, path: ROUTES.ADMIN_MAIL_JOBS },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth(); 

  const isAdmin = user?.role === "ADMIN";

  const handleSignOut = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <aside
      className="app-sidebar"
      style={{
        backgroundColor: "#F7F4EC",
        color: "#1C1C1C",
        forcedColorAdjust: "none",
        colorScheme: "light",
      }}
    >
      {/* ── Brand ── */}
      <div className="sidebar__brand">
        <Link to={ROUTES.DASHBOARD} className="sidebar__brand-link" aria-label="Về trang tổng quan Luyện Là Đậu">
          <img src={Logo} alt="Logo Luyện Là Đậu" className="sidebar__brand-image" />
          <span className="sidebar__brand-logo">Luyện Là Đậu</span>
        </Link>
        {user && (
          <div className="sidebar__account"><FiUser size={18} aria-hidden="true" />
            <div className="sidebar__account-info"><strong title={user.username}>{user.username}</strong><span title={user.email}>{user.email}</span></div>
          </div>
        )}
      </div>

      {/* ── New Session Button ── */}
      <NavLink to="/interviews" className="sidebar__new-session">
        Bắt đầu phỏng vấn
      </NavLink>

      {/* ── Navigation ── */}
      <nav className="sidebar__nav" aria-label="Menu chính">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `sidebar__nav-item ${isActive ? "sidebar__nav-item--active" : ""}`}
          >
            <item.icon size={18} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* ── Admin Section (only for ADMIN role) ── */}
      {isAdmin && (
        <>
          <div className="sidebar__admin-divider" />
          <span className="sidebar__admin-label">Quản trị</span>
          <nav className="sidebar__nav" aria-label="Quản trị">
            {adminItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === ROUTES.ADMIN}
                className={({ isActive }) => `sidebar__nav-item ${isActive ? "sidebar__nav-item--active" : ""}`}
              >
                <item.icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </>
      )}

      {/* ── Spacer ── */}
      <div className="sidebar__spacer" />

      {/* ── Bottom Items ── */}
      <div className="sidebar__bottom">
        {!isAdmin && <NavLink to={ROUTES.PROFILE} className={({ isActive }) => `sidebar__nav-item ${isActive ? "sidebar__nav-item--active" : ""}`}><FiSettings size={17} /><span>Tài khoản và bảo mật</span></NavLink>}
        <button
          type="button"
          onClick={handleSignOut}
          className="sidebar__nav-item sidebar__nav-item--secondary sidebar__signout"
        >
          <FiLogOut size={16} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}

