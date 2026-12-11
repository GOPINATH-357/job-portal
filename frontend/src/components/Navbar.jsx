import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Briefcase, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/format";

export default function Navbar() {
  const { user, isCandidate, isRecruiter, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const links = isRecruiter
    ? [
        { to: "/recruiter/dashboard", label: "Dashboard" },
        { to: "/recruiter/jobs", label: "My jobs" },
        { to: "/recruiter/company", label: "Company" },
      ]
    : isCandidate
    ? [
        { to: "/jobs", label: "Find jobs" },
        { to: "/candidate/applications", label: "My applications" },
        { to: "/candidate/profile", label: "Profile & resume" },
      ]
    : [{ to: "/jobs", label: "Find jobs" }];

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark"><Briefcase size={18} /></span>
          Hirebase
        </Link>

        <nav className={`nav-links ${open ? "open" : ""}`} onClick={() => setOpen(false)}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="nav-link">{l.label}</NavLink>
          ))}
          {user ? (
            <div className="nav-user">
              <span className="avatar sm" title={user.full_name}>{initials(user.full_name)}</span>
              <span className="nav-user-name">{user.full_name}<small>{isRecruiter ? "Recruiter" : "Candidate"}</small></span>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}><LogOut size={16} /> Sign out</button>
            </div>
          ) : (
            <div className="nav-auth">
              <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Create account</Link>
            </div>
          )}
        </nav>

        <button className="icon-btn nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
