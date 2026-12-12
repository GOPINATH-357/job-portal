import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Briefcase, CalendarClock, CalendarDays, CheckCircle2, FileText,
  GraduationCap, Gift, MapPin, Pencil, Send, Users, Wallet,
} from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import CompanyMark from "../components/CompanyMark";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import {
  EMPLOYMENT_TYPES, WORK_MODES, deadlineInfo, formatDate, formatExperience, formatSalary, lines,
} from "../utils/format";

export default function JobDetail() {
  const { id } = useParams();
  const { user, isCandidate, isRecruiter } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [cover, setCover] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/jobs/${id}`).then((r) => setJob(r.data)).catch((e) => setError(errorMessage(e)));
  }, [id, user]);

  useEffect(() => {
    if (isCandidate) api.get("/candidates/me/profile").then((r) => setProfile(r.data)).catch(() => {});
  }, [isCandidate]);

  const apply = async () => {
    setBusy(true);
    try {
      const r = await api.post("/applications", { job_id: job.id, cover_letter: cover || null });
      setJob({ ...job, has_applied: true, application_status: r.data.status });
      toast.success("Application sent. Track it under My applications.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const goToApply = () => {
    const box = document.getElementById("apply");
    box?.scrollIntoView({ behavior: "smooth", block: "center" });
    box?.querySelector("textarea, button, a")?.focus({ preventScroll: true });
  };

  if (error) return <div className="container page"><div className="alert alert-error">{error}</div></div>;
  if (!job) return <Spinner full />;

  const deadline = deadlineInfo(job.application_deadline);
  const isExpired = job.is_expired ?? deadline?.label === "Applications closed";
  const accepting = job.accepting_applications ?? (job.is_active !== false && !isExpired);
  const responsibilities = lines(job.responsibilities);
  const requirements = lines(job.requirements);
  const benefits = lines(job.benefits);

  return (
    <div className="container page">
      <button className="back-link" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Back</button>

      <div className="detail-layout">
        <article className="panel detail-main">
          <div className="detail-head">
            <CompanyMark name={job.company.name} size="lg" />
            <div className="detail-head-text">
              <h1>{job.title}</h1>
              <div className="detail-title-meta">
                <Link to={`/companies/${job.company.id}`} className="link">{job.company.name}</Link>
                {job.department && <span className="muted">{job.department}</span>}
              </div>
            </div>
            {!isRecruiter && (
              job.has_applied ? (
                <Link to="/candidate/applications" className="btn btn-ghost btn-lg detail-cta">
                  <CheckCircle2 size={18} /> Applied, track it
                </Link>
              ) : !accepting ? (
                <button className="btn btn-ghost btn-lg detail-cta" disabled>Applications closed</button>
              ) : !user ? (
                <Link to="/login" state={{ from: `/jobs/${job.id}` }} className="btn btn-primary btn-lg detail-cta">
                  <Send size={18} /> Apply now
                </Link>
              ) : (
                <button className="btn btn-primary btn-lg detail-cta" onClick={goToApply}>
                  <Send size={18} /> Apply now
                </button>
              )
            )}
          </div>

          <dl className="facts">
            <div><dt><MapPin size={16} /> Location</dt><dd>{job.location}, {WORK_MODES[job.work_mode]}</dd></div>
            <div><dt><Briefcase size={16} /> Type</dt><dd>{EMPLOYMENT_TYPES[job.employment_type]}</dd></div>
            <div><dt><Wallet size={16} /> Salary</dt><dd>{formatSalary(job.salary_min, job.salary_max, job.salary_currency)}</dd></div>
            <div><dt><Users size={16} /> Experience</dt><dd>{formatExperience(job.experience_min, job.experience_max)}</dd></div>
            <div><dt><GraduationCap size={16} /> Education</dt><dd>{job.education || "Not specified"}</dd></div>
            <div><dt><Users size={16} /> Openings</dt><dd>{job.openings}</dd></div>
            <div><dt><CalendarDays size={16} /> Posted</dt><dd>{formatDate(job.created_at)}</dd></div>
            <div><dt><CalendarClock size={16} /> Apply by</dt><dd>{deadline ? deadline.date : "Open until filled"}</dd></div>
          </dl>

          <h2 className="h-sub">Skills</h2>
          <div className="chips">{job.skills.map((s) => <span key={s} className="chip">{s}</span>)}</div>

          <h2 className="h-sub">About the role</h2>
          <p className="prose">{job.description}</p>

          {responsibilities.length > 0 && (
            <>
              <h2 className="h-sub">What you'll do</h2>
              <ul className="bullets">{responsibilities.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </>
          )}

          {(requirements.length > 0 || benefits.length > 0) && (
            <div className="detail-section-grid">
              {requirements.length > 0 && (
                <section>
                  <h2 className="h-sub">What we're looking for</h2>
                  <ul className="check-list">
                    {requirements.map((r, i) => <li key={i}><CheckCircle2 size={16} /> {r}</li>)}
                  </ul>
                </section>
              )}
              {benefits.length > 0 && (
                <section>
                  <h2 className="h-sub">Benefits</h2>
                  <ul className="check-list benefit-list">
                    {benefits.map((b, i) => <li key={i}><Gift size={16} /> {b}</li>)}
                  </ul>
                </section>
              )}
            </div>
          )}
        </article>

        <aside className="detail-side">
          <div className="panel apply-box" id="apply">
            {deadline && !job.has_applied && accepting && (
              <div className={`deadline-note badge-${deadline.tone}`}>
                <CalendarClock size={16} /> {deadline.urgent ? `${deadline.label} (${deadline.date})` : deadline.label}
              </div>
            )}

            {!accepting && !job.has_applied ? (
              <>
                <h2>Applications closed</h2>
                <p className="muted">
                  {isExpired
                    ? `The deadline for this role was ${deadline.date}.`
                    : "The employer is no longer accepting applications for this role."}
                </p>
                <Link to="/jobs" className="btn btn-ghost btn-block">Find similar jobs</Link>
              </>
            ) : job.has_applied ? (
              <>
                <h2>You've applied</h2>
                <p className="muted">Current status</p>
                <StatusBadge status={job.application_status} />
                <Link to="/candidate/applications" className="btn btn-ghost btn-block">Track application</Link>
              </>
            ) : !user ? (
              <>
                <h2>Interested?</h2>
                <p className="muted">Sign in as a candidate to apply with your resume.</p>
                <Link to="/login" state={{ from: `/jobs/${job.id}` }} className="btn btn-primary btn-block">Sign in to apply</Link>
                <Link to="/register?role=CANDIDATE" className="btn btn-ghost btn-block">Sign up</Link>
              </>
            ) : isRecruiter ? (
              <>
                <h2>Recruiter view</h2>
                <p className="muted">Candidates see an Apply button here.</p>
                <Link to={`/recruiter/jobs/${job.id}/edit`} className="btn btn-ghost btn-block"><Pencil size={16} /> Edit if this is your job</Link>
              </>
            ) : (
              <>
                <h2>Apply for this job</h2>
                {profile?.resume_filename ? (
                  <div className="resume-pill"><FileText size={16} /> {profile.resume_filename}</div>
                ) : (
                  <div className="alert alert-warn">
                    Upload a resume before applying. <Link to="/candidate/profile">Go to profile</Link>
                  </div>
                )}
                <label className="field">
                  <span>Cover letter <em>(optional)</em></span>
                  <textarea rows={5} value={cover} onChange={(e) => setCover(e.target.value)}
                    placeholder="A few lines on why you're a good fit" maxLength={5000} />
                </label>
                <button className="btn btn-primary btn-block" disabled={busy || !profile?.resume_filename} onClick={apply}>
                  {busy ? "Sending…" : "Send application"}
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
