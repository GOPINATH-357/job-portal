import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Briefcase, Building2, FileText, Home, LayoutDashboard, LogIn, LogOut, Menu, Moon, Sun, UserRound, X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/format";

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("hb-theme", theme); } catch { /* storage unavailable */ }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === "dark" ? "light" : "dark"))];
}

export default function Navbar() {
  const { user, isCandidate, isRecruiter, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const cancelRef = useRef(null);
  const navigate = useNavigate();

  const links = isRecruiter
    ? [
        { to: "/recruiter/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { to: "/recruiter/jobs", label: "My jobs", icon: Briefcase },
        { to: "/recruiter/company", label: "Company", icon: Building2 },
      ]
    : [
        { to: "/", label: "Home", icon: Home, end: true },
        { to: "/jobs", label: "Jobs", icon: Briefcase },
        { to: "/companies", label: "Companies", icon: Building2 },
        ...(isCandidate
          ? [
              { to: "/candidate/applications", label: "Applications", icon: FileText },
              { to: "/candidate/profile", label: "Profile", icon: UserRound },
            ]
          : []),
      ];

  const handleLogout = () => {
    setConfirmOpen(false);
    logout();
    navigate("/");
  };

  useEffect(() => {
    if (!confirmOpen) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && setConfirmOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmOpen]);

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark"><Briefcase size={17} strokeWidth={2.4} /></span>
          Hirebase
        </Link>

        <nav className={`nav-links ${open ? "open" : ""}`} onClick={() => setOpen(false)}>
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="nav-link">
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <button className="nav-square" onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {user ? (
            <>
              <span className="nav-user" title={user.email}>
                <span className="avatar sm">{initials(user.full_name)}</span>
                <span className="nav-user-name">{user.full_name}<small>{isRecruiter ? "Recruiter" : "Candidate"}</small></span>
              </span>
              <button className="nav-square" onClick={() => setConfirmOpen(true)} aria-label="Sign out" title="Sign out">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm"><LogIn size={16} /> Sign in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}
          <button className="nav-square nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {confirmOpen && (
        <div className="modal-backdrop" onClick={() => setConfirmOpen(false)}>
          <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="signout-title"
            onClick={(e) => e.stopPropagation()}>
            <span className="modal-icon"><LogOut size={22} /></span>
            <h2 id="signout-title">Sign out of Hirebase?</h2>
            <p className="muted">You will need to sign in again to apply for jobs or manage your postings.</p>
            <div className="modal-actions">
              <button ref={cancelRef} className="btn btn-ghost" onClick={() => setConfirmOpen(false)}>Stay signed in</button>
              <button className="btn btn-primary" onClick={handleLogout}>Yes, sign out</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
