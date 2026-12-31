import {
  LayoutDashboard,
  Users,
  BookOpen,
  Trophy,
  FileQuestion,
  BarChart3,
  LogOut,
} from "lucide-react";

import { Link, useLocation, useNavigate } from "react-router-dom";

const navigation = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Students", path: "/users", icon: Users },
  { name: "Quizzes", path: "/Quizees", icon: BookOpen },
  { name: "Questions", path: "/questions", icon: FileQuestion },
  { name: "Results", path: "/result", icon: Trophy },
  { name: "Reports", path: "/reports", icon: BarChart3 },
];

export default function Sidebar({ open, setOpen }) {
  const location = useLocation();
  const navigate = useNavigate();

  // Get logged-in user from localStorage
  let user = {};

  try {
    user = JSON.parse(localStorage.getItem("user")) || {};
  } catch (error) {
    console.error("Invalid user session:", error);
  }

  // Get login name
  const loginName =
    user.name || user.username || user.fullName || user.email || "Admin User";

  // Generate avatar initials
  const initials = loginName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  // Logout function
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setOpen(false);
    navigate("/login", { replace: true });
  };

  return (
    <aside className={`sidebar ${open ? "show" : ""}`}>
      <h2 className="logo">
        Quiz<span>Quest</span>
      </h2>

      <p className="menu-label">MAIN MENU</p>

      <nav>
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setOpen(false)}
              className={`nav-link ${
                location.pathname === item.path ? "active" : ""
              }`}
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="profile">
          <div className="avatar">{initials}</div>

          <div>
            <strong>{loginName}</strong>
            <small>{user.role || "Administrator"}</small>
          </div>
        </div>

        <button className="logout-btn" onClick={handleLogout} type="button">
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
}
