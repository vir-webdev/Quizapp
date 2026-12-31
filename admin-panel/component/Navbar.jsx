import { Menu, Bell, Search } from "lucide-react";

export default function Navbar({ open, setOpen }) {
  return (
    <header className="navbar">
      <div className="navbar-left">
        <button className="icon-btn mobile-menu" onClick={() => setOpen(!open)}>
          <Menu />
        </button>

        <div>
          <h3>QuizQuest Admin</h3>
          <small>Manage your quiz platform</small>
        </div>
      </div>

      <div className="nav-actions">
        <button className="icon-btn">
          <Bell />
        </button>

        <div className="avatar">AD</div>
      </div>
    </header>
  );
}
