import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Briefcase, FileText, Mail, MapPin, Phone, Users } from "lucide-react";
import api, { errorMessage, openProtectedFile } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import EmptyState from "../../components/EmptyState";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { RECRUITER_ACTIONS, STATUS, formatDate, initials, timeAgo } from "../../utils/format";

export default function JobApplicants() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const [job, setJob] = useState(null);
  const [apps, setApps] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const selectedId = Number(params.get("open")) || null;

  useEffect(() => {
    Promise.all([api.get(`/jobs/${id}`), api.get(`/recruiter/jobs/${id}/applications`)])
      .then(([j, a]) => {
        setJob(j.data);
        setApps(a.data);
        if (!params.get("open") && a.data.length) setParams({ open: a.data[0].id }, { replace: true });
      })
      .catch((e) => toast.error(errorMessage(e)));
  }, [id]);

  const selected = apps?.find((a) => a.id === selectedId);
  useEffect(() => setNote(selected?.recruiter_note || ""), [selectedId, selected?.recruiter_note]);

  const jobSkills = useMemo(() => (job?.skills || []).map((s) => s.toLowerCase()), [job]);
  const matchCount = (a) => a.candidate.skills.filter((s) => jobSkills.includes(s.toLowerCase())).length;

  const replace = (updated) => setApps((list) => list.map((a) => (a.id === updated.id ? updated : a)));

  const setStatus = async (status) => {
    setBusy(true);
    try {
      const r = await api.patch(`/recruiter/applications/${selected.id}/status`, { status, note: note || null });
      replace(r.data);
      toast.success(`Moved to ${STATUS[status].label}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const saveNote = async () => {
    setBusy(true);
    try {
      const r = await api.patch(`/recruiter/applications/${selected.id}/status`, { status: selected.status, note });
      replace(r.data);
      toast.success("Note saved");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const viewResume = async () => {
    try {
      await openProtectedFile(`/applications/${selected.id}/resume`, selected.resume_filename);
      if (selected.status === "APPLIED") {
        // backend moves it to "Under review" on first view; reflect that locally
        const r = await api.get(`/recruiter/jobs/${id}/applications`);
        setApps(r.data);
      }
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (!apps || !job) return <Spinner full />;

  const counts = apps.reduce((acc, a) => ({ ...acc, [a.status]: (acc[a.status] || 0) + 1 }), {});
  const visible = filter === "ALL" ? apps : apps.filter((a) => a.status === filter);
  const filterKeys = ["ALL", ...Object.keys(STATUS).filter((s) => counts[s])];

  return (
    <div className="container page">
      <Link to="/recruiter/jobs" className="back-link"><ArrowLeft size={16} /> My jobs</Link>
      <div className="page-head">
        <div>
          <h1>{job.title}</h1>
          <p className="muted">{apps.length} {apps.length === 1 ? "applicant" : "applicants"}{!job.is_active && ", closed to new applications"}</p>
        </div>
        <Link to={`/recruiter/jobs/${id}/edit`} className="btn btn-ghost">Edit job</Link>
      </div>

      {apps.length === 0 ? (
        <EmptyState icon={Users} title="No applicants yet" text="Share the job link or check back later." />
      ) : (
        <>
          <div className="tabs" role="tablist">
            {filterKeys.map((k) => (
              <button key={k} className={filter === k ? "active" : ""} onClick={() => setFilter(k)} role="tab" aria-selected={filter === k}>
                {k === "ALL" ? "All" : STATUS[k].label} <span className="tab-count">{k === "ALL" ? apps.length : counts[k]}</span>
              </button>
            ))}
          </div>

          <div className="review-layout">
            <ul className="applicant-list panel">
              {visible.map((a) => (
                <li key={a.id}>
                  <button className={`applicant-item ${a.id === selectedId ? "active" : ""}`} onClick={() => setParams({ open: a.id })}>
                    <span className="avatar">{initials(a.candidate.full_name)}</span>
                    <span className="applicant-text">
                      <strong>{a.candidate.full_name}</strong>
                      <small className="muted">{matchCount(a)}/{jobSkills.length} skills match, {timeAgo(a.applied_at)}</small>
                    </span>
                    <StatusBadge status={a.status} />
                  </button>
                </li>
              ))}
            </ul>

            {selected ? (
              <section className="panel applicant-detail">
                <div className="applicant-head">
                  <span className="avatar lg">{initials(selected.candidate.full_name)}</span>
                  <div>
                    <h2>{selected.candidate.full_name}</h2>
                    {selected.candidate.headline && <p className="muted">{selected.candidate.headline}</p>}
                  </div>
                  <StatusBadge status={selected.status} />
                </div>

                <div className="contact-row">
                  <a href={`mailto:${selected.candidate.email}`}><Mail size={15} /> {selected.candidate.email}</a>
                  {selected.candidate.phone && <span><Phone size={15} /> {selected.candidate.phone}</span>}
                  {selected.candidate.location && <span><MapPin size={15} /> {selected.candidate.location}</span>}
                  <span><Briefcase size={15} /> {selected.candidate.experience_years} yrs experience</span>
                </div>

                <h3 className="h-sub">Skills</h3>
                <div className="chips">
                  {selected.candidate.skills.length ? selected.candidate.skills.map((s) => (
                    <span key={s} className={`chip ${jobSkills.includes(s.toLowerCase()) ? "chip-match" : ""}`}>{s}</span>
                  )) : <span className="muted">No skills listed</span>}
                </div>

                <div className="resume-row">
                  <FileText size={20} />
                  <div><strong>{selected.resume_filename}</strong><small className="muted">Applied {formatDate(selected.applied_at)}</small></div>
                  <button className="btn btn-ghost btn-sm" onClick={viewResume}>Open resume</button>
                </div>

                {selected.cover_letter && (
                  <>
                    <h3 className="h-sub">Cover letter</h3>
                    <p className="prose quote">{selected.cover_letter}</p>
                  </>
                )}

                {selected.status === "WITHDRAWN" ? (
                  <div className="alert alert-info">The candidate withdrew this application.</div>
                ) : (
                  <>
                    <h3 className="h-sub">Move to stage</h3>
                    <div className="stage-buttons">
                      {RECRUITER_ACTIONS.map((s) => (
                        <button key={s} disabled={busy || s === selected.status}
                          className={`stage-btn tone-${STATUS[s].tone} ${s === selected.status ? "current" : ""}`}
                          onClick={() => setStatus(s)}>
                          {STATUS[s].label}
                        </button>
                      ))}
                    </div>
                    <label className="field">
                      <span>Note</span>
                      <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
                        placeholder="e.g. Strong API design, schedule technical round" />
                      <small className="hint">Saved on the application. When you change stage, it's also shown in the candidate's history.</small>
                    </label>
                    <button className="btn btn-ghost btn-sm" onClick={saveNote} disabled={busy || note === (selected.recruiter_note || "")}>Save note</button>
                  </>
                )}

                <h3 className="h-sub">History</h3>
                <ol className="timeline">
                  {[...selected.history].reverse().map((h, i) => (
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
              </section>
            ) : (
              <section className="panel"><p className="muted">Select an applicant to review.</p></section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
