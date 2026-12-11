import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Building2, UserRound } from "lucide-react";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [params] = useSearchParams();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(params.get("role") === "RECRUITER" ? "RECRUITER" : "CANDIDATE");
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", password: "", company_name: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const payload = { ...form, role, phone: form.phone || null };
      if (role === "CANDIDATE") delete payload.company_name;
      const user = await register(payload);
      navigate(user.role === "RECRUITER" ? "/recruiter/company?welcome=1" : "/candidate/profile?welcome=1");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h1>Create your account</h1>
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

        {error && <div className="alert alert-error">{error}</div>}

        <label className="field"><span>Full name</span>
          <input required minLength={2} value={form.full_name} onChange={set("full_name")} autoComplete="name" />
        </label>
        {role === "RECRUITER" && (
          <label className="field"><span>Company name</span>
            <input required value={form.company_name} onChange={set("company_name")} autoComplete="organization" />
          </label>
        )}
        <div className="grid-2">
          <label className="field"><span>Email</span>
            <input type="email" required value={form.email} onChange={set("email")} autoComplete="email" />
          </label>
          <label className="field"><span>Phone <em>(optional)</em></span>
            <input value={form.phone} onChange={set("phone")} autoComplete="tel" />
          </label>
        </div>
        <label className="field"><span>Password</span>
          <input type="password" required minLength={8} value={form.password} onChange={set("password")} autoComplete="new-password" />
          <small className="hint">At least 8 characters.</small>
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Creating account…" : role === "RECRUITER" ? "Create recruiter account" : "Create candidate account"}
        </button>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
