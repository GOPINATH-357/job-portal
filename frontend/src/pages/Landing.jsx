import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3, Building2, Code2, Cpu, FileCheck2, Landmark, MapPin, Megaphone, Palette, Search, ServerCog, UserRoundSearch,
} from "lucide-react";
import api from "../api/client";
import CompanyMark from "../components/CompanyMark";
import JobCard from "../components/JobCard";
import { useAuth } from "../context/AuthContext";
import { EMPLOYMENT_TYPES, formatSalary } from "../utils/format";

const POPULAR = ["Software developer", "UX designer", "Data analyst", "Marketing"];

const CATEGORIES = [
  { label: "Software development", q: "developer", icon: Code2 },
  { label: "Data & analytics", q: "data", icon: BarChart3 },
  { label: "Design", q: "design", icon: Palette },
  { label: "DevOps & cloud", q: "devops", icon: ServerCog },
  { label: "Marketing", q: "marketing", icon: Megaphone },
  { label: "Finance", q: "finance", icon: Landmark },
  { label: "AI & machine learning", q: "machine learning", icon: Cpu },
  { label: "Management", q: "manager", icon: Building2 },
];

export default function Landing() {
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [latest, setLatest] = useState([]);
  const [total, setTotal] = useState(0);
  const navigate = useNavigate();
  const { user, isRecruiter } = useAuth();

  useEffect(() => {
    api.get("/jobs", { params: { size: 6 } }).then((r) => {
      setLatest(r.data.items);
      setTotal(r.data.total);
    }).catch(() => {});
  }, []);

  const search = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (role.trim()) p.set("q", role.trim());
    if (location.trim()) p.set("location", location.trim());
    navigate(`/jobs?${p}`);
  };

  return (
    <>
      <section className="hero">
        <svg className="hero-wave" viewBox="0 0 1440 600" preserveAspectRatio="none" aria-hidden>
          <path d="M0 600 C 260 420, 520 330, 900 330 C 1180 330, 1330 160, 1440 0 L1440 600 Z" />
        </svg>
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1 className="hero-title">Find the job that fits your skills</h1>
            <p className="hero-lead">
              Search open roles by skill, city, salary and job type. Apply with the resume you
              upload once, then follow each application from review to offer.
            </p>
            <form className="hero-search" onSubmit={search}>
              <label className="hero-field">
                <span>Location</span>
                <div className="hero-input"><MapPin size={17} />
                  <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or Remote" />
                </div>
              </label>
              <label className="hero-field">
                <span>Job role or skill</span>
                <div className="hero-input"><Search size={17} />
                  <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. React developer" />
                </div>
              </label>
              <button className="btn btn-primary btn-lg" type="submit">Search jobs</button>
            </form>
            <div className="popular">
              <span>Popular searches:</span>
              {POPULAR.map((q) => (
                <Link key={q} to={`/jobs?q=${encodeURIComponent(q)}`} className="pill-link">{q}</Link>
              ))}
            </div>
          </div>

          <div className="hero-visual" aria-label="Latest openings">
            <div className="hero-frame">
              <div className="hero-board">
                <p className="hero-board-head">Hiring now <strong>{total} open roles</strong></p>
                {latest.slice(0, 3).map((j) => (
                  <Link key={j.id} to={`/jobs/${j.id}`} className="mini-job">
                    <CompanyMark name={j.company.name} />
                    <div>
                      <strong>{j.title}</strong>
                      <span>{j.company.name}, {j.location}</span>
                    </div>
                    <span className="mini-job-tag">{EMPLOYMENT_TYPES[j.employment_type]}</span>
                    <span className="mini-job-pay">{formatSalary(j.salary_min, j.salary_max, j.salary_currency)}</span>
                  </Link>
                ))}
                {latest.length === 0 && <p className="muted">New roles appear here as recruiters post them.</p>}
              </div>
              <span className="frame-badge top"><Search size={20} /></span>
              <span className="frame-badge bottom"><MapPin size={22} /></span>
            </div>
          </div>
        </div>
      </section>

      <section className="categories">
        <div className="container">
          <h2 className="categories-title">Explore job categories</h2>
          <div className="category-grid">
            {CATEGORIES.map(({ label, q, icon: Icon }) => (
              <Link key={label} to={`/jobs?q=${encodeURIComponent(q)}`} className="category">
                <span className="category-icon"><Icon size={22} /></span>
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Latest openings</h2>
          <Link to="/jobs" className="link">See all {total} jobs</Link>
        </div>
        <div className="job-grid">
          {latest.map((j) => <JobCard key={j.id} job={j} />)}
        </div>
      </section>

      <section className="container section two-paths">
        <div className="path-card">
          <UserRoundSearch size={28} />
          <h3>For job seekers</h3>
          <p>Upload your resume once, apply in one click, and follow every application from review to offer.</p>
          {!user && <Link to="/register?role=CANDIDATE" className="btn btn-primary">Sign up as a candidate</Link>}
        </div>
        <div className="path-card dark">
          <Building2 size={28} />
          <h3>For employers</h3>
          <p>Build your company profile, post roles, and move applicants through shortlist, interview and offer.</p>
          {!user && <Link to="/register?role=RECRUITER" className="btn btn-light">Sign up as a recruiter</Link>}
          {isRecruiter && <Link to="/recruiter/jobs/new" className="btn btn-light"><FileCheck2 size={16} /> Post a job</Link>}
        </div>
      </section>
    </>
  );
}
