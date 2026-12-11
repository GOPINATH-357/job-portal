import { Link } from "react-router-dom";
import { Clock, Wallet, MapPin, Briefcase } from "lucide-react";
import CompanyMark from "./CompanyMark";
import { EMPLOYMENT_TYPES, WORK_MODES, formatExperience, formatSalary, timeAgo } from "../utils/format";

export default function JobCard({ job, highlight = [] }) {
  const hl = highlight.map((h) => h.toLowerCase());
  return (
    <Link to={`/jobs/${job.id}`} className="job-card">
      <CompanyMark name={job.company.name} />
      <div className="job-card-body">
        <div className="job-card-top">
          <div>
            <h3 className="job-title">{job.title}</h3>
            <p className="job-company">{job.company.name}</p>
          </div>
          <span className="job-posted"><Clock size={14} /> {timeAgo(job.created_at)}</span>
        </div>
        <div className="job-meta">
          <span><MapPin size={15} /> {job.location}, {WORK_MODES[job.work_mode]}</span>
          <span><Briefcase size={15} /> {EMPLOYMENT_TYPES[job.employment_type]}, {formatExperience(job.experience_min, job.experience_max)}</span>
          <span className="job-salary"><Wallet size={15} /> {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}</span>
        </div>
        <div className="chips">
          {job.skills.slice(0, 6).map((s) => (
            <span key={s} className={`chip ${hl.some((h) => s.toLowerCase().includes(h)) ? "chip-match" : ""}`}>{s}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}
