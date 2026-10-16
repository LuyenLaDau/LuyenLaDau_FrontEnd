import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import {
  FiGrid,
  FiMessageSquare,
  FiClipboard,
  FiBook,
  FiCode,
  FiHelpCircle,
  FiArchive,
  FiLogOut,
  FiUsers,
} from "react-icons/fi";

const navItems = [
  { label: "Dashboard", icon: FiGrid, path: ROUTES.DASHBOARD },
  { label: "Mock Interview", icon: FiMessageSquare, path: "/interviews" },
  { label: "Live Coding", icon: FiCode, path: ROUTES.LIVE_CODING },
  { label: "Đánh giá CV", icon: FiClipboard, path: ROUTES.RUBRICS },
  { label: "Ngân Hàng Câu Hỏi", icon: FiBook, path: "/library" },
];

const adminItems = [
  { label: "Quản lý Users", icon: FiUsers, path: ROUTES.ADMIN_USERS },
  { label: "Quản lý Problems", icon: FiCode, path: ROUTES.ADMIN_PROBLEMS },
  { label: "Ngân hàng Câu hỏi", icon: FiBook, path: ROUTES.ADMIN_QUESTIONS },
];

const bottomItems = [
  { label: "Support", icon: FiHelpCircle, path: "/support" },
  { label: "Archive", icon: FiArchive, path: "/archive" },
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth(); 

  const isActive = (path: string) => location.pathname === path;
  const isAdmin = user?.role === "ADMIN";

  const handleSignOut = async () => {
    await logout();
    navigate(ROUTES.HOME);
  };

  return (
    <aside
      className="sidebar"
      style={{
        backgroundColor: "#F7F4EC",
        color: "#1C1C1C",
        forcedColorAdjust: "none",
        colorScheme: "light",
      }}
    >
      {/* ── Brand ── */}
      <div className="sidebar__brand">
        <span className="sidebar__brand-logo">Luyện Là Đậu</span>
        <span className="sidebar__brand-sub">Interview Coach</span>
        {user && (
          <span className="sidebar__brand-session">
            {user.username}
          </span>
        )}
      </div>

      {/* ── New Session Button ── */}
      <NavLink to="/interviews/new" className="sidebar__new-session">
        Start New Session
      </NavLink>

      {/* ── Navigation ── */}
      <nav className="sidebar__nav">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={`sidebar__nav-item ${isActive(item.path) ? "sidebar__nav-item--active" : ""}`}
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
          <span className="sidebar__admin-label">Admin</span>
          <nav className="sidebar__nav">
            {adminItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={`sidebar__nav-item ${isActive(item.path) ? "sidebar__nav-item--active" : ""}`}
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
        {bottomItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className="sidebar__nav-item sidebar__nav-item--secondary"
          >
            <item.icon size={16} />
            <span>{item.label}</span>
          </NavLink>
        ))}

        <button
          onClick={handleSignOut}
          className="sidebar__nav-item sidebar__nav-item--secondary sidebar__signout"
        >
          <FiLogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}

