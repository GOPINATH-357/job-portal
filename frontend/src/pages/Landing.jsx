import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, FileCheck2, Search, UserRoundSearch } from "lucide-react";
import api from "../api/client";
import JobCard from "../components/JobCard";
import { useAuth } from "../context/AuthContext";

const QUICK = ["Python", "React", "Java", "Data Analyst", "DevOps"];

export default function Landing() {
  const [skill, setSkill] = useState("");
  const [location, setLocation] = useState("");
  const [latest, setLatest] = useState([]);
  const [total, setTotal] = useState(0);
  const navigate = useNavigate();
  const { user, isRecruiter } = useAuth();

  useEffect(() => {
    api.get("/jobs", { params: { size: 4 } }).then((r) => {
      setLatest(r.data.items);
      setTotal(r.data.total);
    }).catch(() => {});
  }, []);

  const search = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (skill.trim()) p.set("skill", skill.trim());
    if (location.trim()) p.set("location", location.trim());
    navigate(`/jobs?${p}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <h1 className="hero-title">Find work that fits your skills.</h1>
          <form className="sentence-search" onSubmit={search}>
            <span>I'm looking for</span>
            <label className="sentence-field">
              <span className="sr-only">Skill or job title</span>
              <input value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="any skill" />
            </label>
            <span>roles in</span>
            <label className="sentence-field">
              <span className="sr-only">Location</span>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="any city" />
            </label>
            <button className="btn btn-primary btn-lg" type="submit"><Search size={18} /> Search jobs</button>
          </form>
          <div className="quick-skills">
            <span>Popular:</span>
            {QUICK.map((q) => (
              <Link key={q} to={`/jobs?skill=${encodeURIComponent(q)}`} className="chip chip-link">{q}</Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Latest openings</h2>
          <Link to="/jobs" className="link">See all {total} jobs</Link>
        </div>
        <div className="job-list">
          {latest.map((j) => <JobCard key={j.id} job={j} />)}
        </div>
      </section>

      <section className="container section two-paths">
        <div className="path-card">
          <UserRoundSearch size={28} />
          <h3>For job seekers</h3>
          <p>Upload your resume once, apply in one click, and follow every application from review to offer.</p>
          {!user && <Link to="/register?role=CANDIDATE" className="btn btn-primary">Create a candidate account</Link>}
        </div>
        <div className="path-card dark">
          <Building2 size={28} />
          <h3>For employers</h3>
          <p>Build your company profile, post roles, and move applicants through shortlist, interview and offer.</p>
          {!user && <Link to="/register?role=RECRUITER" className="btn btn-light">Start hiring</Link>}
          {isRecruiter && <Link to="/recruiter/jobs/new" className="btn btn-light"><FileCheck2 size={16} /> Post a job</Link>}
        </div>
      </section>
    </>
  );
}
