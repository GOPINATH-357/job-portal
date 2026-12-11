import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Inbox, MapPin } from "lucide-react";
import api, { errorMessage } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import CompanyMark from "../../components/CompanyMark";
import EmptyState from "../../components/EmptyState";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import StatusPipeline from "../../components/StatusPipeline";
import { STATUS, formatDate, timeAgo } from "../../utils/format";

const TABS = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "In progress" },
  { key: "INTERVIEW", label: "Interviews" },
  { key: "CLOSED", label: "Closed" },
];
const CLOSED = ["REJECTED", "WITHDRAWN", "HIRED"];

export default function MyApplications() {
  const toast = useToast();
  const [apps, setApps] = useState(null);
  const [tab, setTab] = useState("ALL");
  const [open, setOpen] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  useEffect(() => {
    api.get("/applications/me").then((r) => setApps(r.data)).catch((e) => toast.error(errorMessage(e)));
  }, []);

  const withdraw = async (id) => {
    try {
      const r = await api.patch(`/applications/${id}/withdraw`);
      setApps(apps.map((a) => (a.id === id ? r.data : a)));
      toast.success("Application withdrawn");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setConfirmId(null);
    }
  };

  if (!apps) return <Spinner full />;

  const filtered = apps.filter((a) =>
    tab === "ALL" ? true
      : tab === "ACTIVE" ? !CLOSED.includes(a.status)
      : tab === "INTERVIEW" ? a.status === "INTERVIEW"
      : CLOSED.includes(a.status)
  );
  const count = (key) => apps.filter((a) =>
    key === "ALL" ? true : key === "ACTIVE" ? !CLOSED.includes(a.status) : key === "INTERVIEW" ? a.status === "INTERVIEW" : CLOSED.includes(a.status)
  ).length;

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1>My applications</h1>
          <p className="muted">Follow each application as the employer reviews it.</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? "active" : ""} onClick={() => setTab(t.key)}>
            {t.label} <span className="tab-count">{count(t.key)}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Inbox} title={apps.length ? "Nothing in this tab" : "You haven't applied yet"}
          text={apps.length ? "Switch tabs to see your other applications." : "Find a role that matches your skills and apply in one click."}
          action={!apps.length && <Link to="/jobs" className="btn btn-primary">Browse jobs</Link>} />
      ) : (
        <div className="app-list">
          {filtered.map((a) => (
            <article key={a.id} className="panel app-card">
              <div className="app-card-head">
                <CompanyMark name={a.job.company.name} />
                <div className="app-card-title">
                  <Link to={`/jobs/${a.job.id}`}><h3>{a.job.title}</h3></Link>
                  <p className="muted">{a.job.company.name} <MapPin size={13} /> {a.job.location}</p>
                </div>
                <div className="app-card-status">
                  <StatusBadge status={a.status} />
                  <small className="muted">Updated {timeAgo(a.updated_at)}</small>
                </div>
              </div>

              <StatusPipeline status={a.status} />
              {(a.status === "REJECTED" || a.status === "WITHDRAWN") && (
                <p className="closed-note">
                  {a.status === "REJECTED" ? "The employer decided not to move forward with this application." : "You withdrew this application."}
                </p>
              )}

              <div className="app-card-foot">
                <button className="btn btn-ghost btn-sm" onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id}>
                  <ChevronDown size={16} className={open === a.id ? "rot" : ""} /> {open === a.id ? "Hide history" : "Show history"}
                </button>
                {!CLOSED.includes(a.status) && (
                  confirmId === a.id ? (
                    <span className="confirm-inline">
                      Withdraw this application?
                      <button className="btn btn-danger btn-sm" onClick={() => withdraw(a.id)}>Withdraw</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>Keep</button>
                    </span>
                  ) : (
                    <button className="btn btn-text btn-sm" onClick={() => setConfirmId(a.id)}>Withdraw</button>
                  )
                )}
              </div>

              {open === a.id && (
                <ol className="timeline">
                  {[...a.history].reverse().map((h, i) => (
                    <li key={i}>
                      <span className={`tl-dot tone-${STATUS[h.status]?.tone}`} />
                      <div>
                        <strong>{STATUS[h.status]?.label}</strong>
                        <small className="muted">{formatDate(h.changed_at)}</small>
                        {h.note && <p>{h.note}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
