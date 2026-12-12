import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Building2, Eye, EyeOff, Lock, Mail, Phone, Search, Send, TrendingUp, UserRound,
} from "lucide-react";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import "./AuthPage.css";

const FEATURES = [
  { icon: Search, title: "Search by what matters", text: "Filter roles by skill, location, salary and employment type." },
  { icon: Send, title: "Apply in one click", text: "Upload your resume once and reuse it for every application." },
  { icon: TrendingUp, title: "Track every stage", text: "See when you're reviewed, shortlisted, invited to interview or offered." },
  { icon: Building2, title: "Built for recruiters too", text: "Post jobs, review applicants and move them through your hiring stages." },
];

/**
 * One page for both Sign in (/login) and Sign up (/register).
 * The left brand panel stays put; only the form on the right switches.
 */
export default function AuthPage() {
  const location = useLocation();
  const mode = location.pathname === "/register" ? "signup" : "signin";

  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <div className="auth-aside-inner">
          <h2 className="auth-headline">Your next role, or your next hire, starts here.</h2>
          <ul className="auth-features">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="auth-feature-icon"><Icon size={20} /></span>
                <div>
                  <strong>{title}</strong>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="auth-main">
        {/* key forces a fresh form + fade-in animation when switching */}
        <div key={mode} className="auth-form-wrap">
          {mode === "signin" ? <SignInForm /> : <SignUpForm />}
        </div>
      </main>
    </div>
  );
}

/* ---------- Shared input pieces ---------- */

function IconInput({ icon: Icon, ...props }) {
  return (
    <div className="auth-input">
      <Icon size={18} />
      <input {...props} />
    </div>
  );
}

function PasswordInput({ value, onChange, autoComplete, placeholder, minLength }) {
  const [show, setShow] = useState(false);
  return (
    <div className="auth-input">
      <Lock size={18} />
      <input
        type={show ? "text" : "password"}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
      <button type="button" className="auth-eye" onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

/* ---------- Sign in ---------- */

function SignInForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(form.email.trim(), form.password);
      const fallback = user.role === "RECRUITER" ? "/recruiter/dashboard" : "/jobs";
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h1>Sign in to Hirebase</h1>
      <p className="auth-sub">Use the email and password you registered with.</p>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <label className="auth-field">
        <span>Email</span>
        <IconInput icon={Mail} type="email" required autoComplete="email" placeholder="you@example.com"
          value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>

      <label className="auth-field">
        <span>Password</span>
        <PasswordInput autoComplete="current-password" placeholder="Your password"
          value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </label>

      <button className="btn btn-primary btn-block auth-submit" disabled={busy || !form.email || !form.password}>
        {busy ? "Signing in…" : "Sign in"}
      </button>

      <p className="auth-switch">
        New to Hirebase? <Link to="/register" state={location.state}>Sign up</Link>
      </p>
    </form>
  );
}

/* ---------- Sign up ---------- */

function SignUpForm() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get("role") === "RECRUITER" ? "RECRUITER" : "CANDIDATE");
  const [form, setForm] = useState({ full_name: "", company_name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (params.get("role") === "RECRUITER") setRole("RECRUITER");
    if (params.get("role") === "CANDIDATE") setRole("CANDIDATE");
  }, [params]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        password: form.password,
        role,
      };
      if (role === "RECRUITER") payload.company_name = form.company_name.trim();
      const user = await register(payload);
      navigate(user.role === "RECRUITER" ? "/recruiter/company?welcome=1" : "/candidate/profile?welcome=1");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const ready =
    form.full_name.trim() && form.email.trim() && form.password &&
    (role === "CANDIDATE" || form.company_name.trim());

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h1>Create your Hirebase account</h1>
      <p className="auth-sub">Tell us how you'll use Hirebase.</p>

      <div className="role-switch" role="radiogroup" aria-label="Account type">
        <button type="button" role="radio" aria-checked={role === "CANDIDATE"}
          className={role === "CANDIDATE" ? "active" : ""} onClick={() => setRole("CANDIDATE")}>
          <UserRound size={20} />
          <strong>I want a job</strong>
          <small>Search and apply</small>
        </button>
        <button type="button" role="radio" aria-checked={role === "RECRUITER"}
          className={role === "RECRUITER" ? "active" : ""} onClick={() => setRole("RECRUITER")}>
          <Building2 size={20} />
          <strong>I'm hiring</strong>
          <small>Post jobs, review applicants</small>
        </button>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <label className="auth-field">
        <span>Full name</span>
        <IconInput icon={UserRound} required autoComplete="name" placeholder="Your full name"
          value={form.full_name} onChange={set("full_name")} />
      </label>

      {role === "RECRUITER" && (
        <label className="auth-field">
          <span>Company name</span>
          <IconInput icon={Building2} required autoComplete="organization" placeholder="Where you're hiring for"
            value={form.company_name} onChange={set("company_name")} />
        </label>
      )}

      <div className="auth-row">
        <label className="auth-field">
          <span>Email</span>
          <IconInput icon={Mail} type="email" required autoComplete="email" placeholder="you@example.com"
            value={form.email} onChange={set("email")} />
        </label>
        <label className="auth-field">
          <span>Phone <em>(optional)</em></span>
          <IconInput icon={Phone} type="tel" autoComplete="tel" placeholder="98765 43210"
            value={form.phone} onChange={set("phone")} />
        </label>
      </div>

      <label className="auth-field">
        <span>Password</span>
        <PasswordInput autoComplete="new-password" placeholder="At least 8 characters" minLength={8}
          value={form.password} onChange={set("password")} />
      </label>

      <button className="btn btn-primary btn-block auth-submit" disabled={busy || !ready}>
        {busy ? "Creating account…" : "Sign up"}
      </button>

      <p className="auth-switch">
        Already have an account? <Link to="/login" state={location.state}>Sign in</Link>
      </p>
    </form>
  );
}
