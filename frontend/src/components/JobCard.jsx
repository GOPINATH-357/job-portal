import { Link } from "react-router-dom";
import { Briefcase, CalendarClock, Clock, MapPin, Send, Wallet } from "lucide-react";
import CompanyMark from "./CompanyMark";
import { EMPLOYMENT_TYPES, WORK_MODES, deadlineInfo, formatExperience, formatSalary, timeAgo } from "../utils/format";

export default function JobCard({ job, highlight = [] }) {
  const hl = highlight.map((h) => h.toLowerCase());
  const deadline = deadlineInfo(job.application_deadline);

  return (
    <Link to={`/jobs/${job.id}`} className="job-card">
      <CompanyMark name={job.company.name} />
      <div className="job-card-body">
        <div className="job-card-top">
          <div>
            <h3 className="job-title">{job.title}</h3>
            <p className="job-company">
              {job.company.name}
              {job.department && <span className="job-dept">, {job.department}</span>}
            </p>
          </div>
          <span className="job-posted"><Clock size={14} /> {timeAgo(job.created_at)}</span>
        </div>
        <div className="job-meta">
          <span><MapPin size={15} /> {job.location}, {WORK_MODES[job.work_mode]}</span>
          <span><Briefcase size={15} /> {EMPLOYMENT_TYPES[job.employment_type]}, {formatExperience(job.experience_min, job.experience_max)}</span>
          <span className="job-salary"><Wallet size={15} /> {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}</span>
        </div>
        <div className="job-card-foot">
          <div className="chips">
            {job.skills.slice(0, 6).map((s) => (
              <span key={s} className={`chip ${hl.some((h) => s.toLowerCase().includes(h)) ? "chip-match" : ""}`}>{s}</span>
            ))}
          </div>
          <span className="card-apply"><Send size={14} /> {job.is_active === false || job.has_applied ? "View job" : "Apply now"}</span>
          {deadline && (
            <span className={`job-deadline ${deadline.urgent ? `badge badge-${deadline.tone}` : ""}`}>
              <CalendarClock size={14} /> {deadline.label}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
