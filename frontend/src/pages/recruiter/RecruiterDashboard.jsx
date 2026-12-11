import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import api, { errorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import EmptyState from "../../components/EmptyState";
import { Inbox } from "lucide-react";
import { STATUS, initials, timeAgo } from "../../utils/format";

const FUNNEL = ["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "OFFERED", "HIRED", "REJECTED"];

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/recruiter/dashboard").then((r) => setStats(r.data)).catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <div className="container page"><div className="alert alert-error">{error}</div></div>;
  if (!stats) return <Spinner full />;

  const max = Math.max(1, ...FUNNEL.map((s) => stats.by_status[s]));

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1>Hello, {user.full_name.split(" ")[0]}</h1>
          <p className="muted">
            {stats.new_applications
              ? `${stats.new_applications} new ${stats.new_applications === 1 ? "application is" : "applications are"} waiting for review.`
              : "You're up to date on new applications."}
          </p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn btn-primary"><Plus size={18} /> Post a job</Link>
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-num">{stats.active_jobs}</span><span>Open jobs <small>of {stats.total_jobs}</small></span></div>
        <div className="stat"><span className="stat-num">{stats.total_applications}</span><span>Applications</span></div>
        <div className="stat"><span className="stat-num">{stats.shortlisted}</span><span>Shortlisted</span></div>
        <div className="stat"><span className="stat-num">{stats.interviews}</span><span>In interviews</span></div>
        <div className="stat"><span className="stat-num">{stats.hired}</span><span>Hired</span></div>
      </div>

      <div className="dash-grid">
        <section className="panel">
          <h2 className="panel-title">Applications by stage</h2>
          <div className="funnel">
            {FUNNEL.map((s) => (
              <div key={s} className="funnel-row">
                <span className="funnel-label">{STATUS[s].label}</span>
                <span className="funnel-track">
                  <span className={`funnel-bar tone-${STATUS[s].tone}`} style={{ width: `${(stats.by_status[s] / max) * 100}%` }} />
                </span>
                <span className="funnel-num">{stats.by_status[s]}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-title-row">
            <h2 className="panel-title">Recent applicants</h2>
            <Link to="/recruiter/jobs" className="link">All jobs</Link>
          </div>
          {stats.recent_applications.length === 0 ? (
            <EmptyState icon={Inbox} title="No applicants yet" text="Applications appear here as soon as candidates apply." />
          ) : (
            <ul className="recent-list">
              {stats.recent_applications.map((a) => (
                <li key={a.id}>
                  <Link to={`/recruiter/jobs/${a.job_id}/applicants?open=${a.id}`} className="recent-item">
                    <span className="avatar">{initials(a.candidate.full_name)}</span>
                    <span className="recent-text">
                      <strong>{a.candidate.full_name}</strong>
                      <small className="muted">{a.job_title}, {timeAgo(a.applied_at)}</small>
                    </span>
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
