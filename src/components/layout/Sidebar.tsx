import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import {
  FiGrid,
  FiMessageSquare,
  FiTrendingUp,
  FiClipboard,
  FiFileText,
  FiBook,
  FiCode,
  FiHelpCircle,
  FiArchive,
  FiLogOut,
} from "react-icons/fi";

const navItems = [
  { label: "Dashboard", icon: FiGrid, path: ROUTES.DASHBOARD },
  { label: "Mock Interview", icon: FiMessageSquare, path: "/interviews" },
  { label: "Live Coding", icon: FiCode, path: ROUTES.LIVE_CODING },
  { label: "Chấm Điểm CV", icon: FiClipboard, path: ROUTES.RUBRICS },
  { label: "Ngân Hàng Câu Hỏi", icon: FiBook, path: "/library" },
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

  const handleSignOut = () => {
    logout();
    navigate(ROUTES.HOME);
  };

  return (
    <aside className="sidebar">
      {/* ── Brand ── */}
      <div className="sidebar__brand">
        <span className="sidebar__brand-logo">Luyện Là Đậu</span>
        <span className="sidebar__brand-sub">Interview Coach</span>
        {user && (
          <span className="sidebar__brand-session">
            {user.name}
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
