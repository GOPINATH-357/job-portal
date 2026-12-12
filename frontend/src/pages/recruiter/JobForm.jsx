import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api, { errorMessage } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import SkillInput from "../../components/SkillInput";
import Spinner from "../../components/Spinner";
import { EDUCATION_SUGGESTIONS, EMPLOYMENT_TYPES, WORK_MODES, todayISO } from "../../utils/format";

const EMPTY = {
  title: "", department: "", description: "", responsibilities: "", requirements: "", benefits: "",
  skills: [], education: "", location: "",
  employment_type: "FULL_TIME", work_mode: "ONSITE",
  salary_min: "", salary_max: "", salary_currency: "INR",
  experience_min: 0, experience_max: "", openings: 1,
  application_deadline: "", is_active: true,
};

const num = (v) => (v === "" || v == null ? null : Number(v));
const textOrNull = (v) => (v && v.trim() ? v.trim() : null);

export default function JobForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(editing ? null : EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api.get(`/jobs/${id}`).then((r) => {
      const j = r.data;
      setForm({
        ...EMPTY,
        ...j,
        department: j.department || "",
        responsibilities: j.responsibilities || "",
        requirements: j.requirements || "",
        benefits: j.benefits || "",
        education: j.education || "",
        salary_min: j.salary_min ?? "",
        salary_max: j.salary_max ?? "",
        experience_max: j.experience_max ?? "",
        application_deadline: j.application_deadline || "",
      });
    }).catch((e) => setError(errorMessage(e)));
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.skills.length) return setError("Add at least one skill so candidates can find this job.");
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      department: textOrNull(form.department),
      description: form.description,
      responsibilities: textOrNull(form.responsibilities),
      requirements: textOrNull(form.requirements),
      benefits: textOrNull(form.benefits),
      skills: form.skills,
      education: textOrNull(form.education),
      location: form.location.trim(),
      employment_type: form.employment_type,
      work_mode: form.work_mode,
      salary_min: num(form.salary_min),
      salary_max: num(form.salary_max),
      salary_currency: form.salary_currency,
      experience_min: Number(form.experience_min) || 0,
      experience_max: num(form.experience_max),
      openings: Number(form.openings) || 1,
      application_deadline: form.application_deadline || null,
      is_active: form.is_active,
    };
    try {
      if (editing) await api.put(`/jobs/${id}`, payload);
      else await api.post("/jobs", payload);
      toast.success(editing ? "Job updated" : "Job posted");
      navigate("/recruiter/jobs");
    } catch (err) {
      setError(errorMessage(err));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  if (!form) return error ? <div className="container page"><div className="alert alert-error">{error}</div></div> : <Spinner full />;

  return (
    <div className="container page narrow">
      <Link to="/recruiter/jobs" className="back-link"><ArrowLeft size={16} /> My jobs</Link>
      <div className="page-head"><h1>{editing ? "Edit job" : "Post a job"}</h1></div>
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={submit}>
        <section className="panel">
          <h2 className="panel-title">The role</h2>
          <div className="grid-2">
            <label className="field"><span>Job title</span>
              <input required minLength={3} value={form.title} onChange={set("title")} placeholder="e.g. Senior Python Developer" />
            </label>
            <label className="field"><span>Department <em>(optional)</em></span>
              <input value={form.department} onChange={set("department")} placeholder="e.g. Engineering" maxLength={120} />
            </label>
          </div>
          <div className="field"><label htmlFor="job-skills">Required skills</label>
            <SkillInput id="job-skills" value={form.skills} onChange={(skills) => setForm({ ...form, skills })} />
            <small className="hint">Candidates search by these, so list the main ones.</small>
          </div>
          <label className="field"><span>Description</span>
            <textarea required minLength={20} rows={6} value={form.description} onChange={set("description")}
              placeholder="What the team does and what this person will own" />
          </label>
          <label className="field"><span>Responsibilities <em>(one per line, optional)</em></span>
            <textarea rows={4} value={form.responsibilities} onChange={set("responsibilities")}
              placeholder={"Build REST APIs\nReview pull requests"} />
          </label>
        </section>

        <section className="panel">
          <h2 className="panel-title">Candidate requirements</h2>
          <p className="form-section-hint">Shown on the job page as a checklist, so candidates can judge their fit.</p>
          <label className="field"><span>Education</span>
            <input list="education-options" value={form.education} onChange={set("education")}
              placeholder="e.g. B.E./B.Tech in Computer Science" maxLength={160} />
            <datalist id="education-options">
              {EDUCATION_SUGGESTIONS.map((e) => <option key={e} value={e} />)}
            </datalist>
          </label>
          <label className="field"><span>Requirements <em>(one per line)</em></span>
            <textarea rows={4} value={form.requirements} onChange={set("requirements")}
              placeholder={"3+ years with Python\nGood communication in English"} />
          </label>
          <label className="field"><span>Benefits <em>(one per line)</em></span>
            <textarea rows={4} value={form.benefits} onChange={set("benefits")}
              placeholder={"Health insurance\nHybrid work\nAnnual bonus"} />
          </label>
        </section>

        <section className="panel">
          <h2 className="panel-title">Location and type</h2>
          <div className="grid-3">
            <label className="field"><span>Location</span>
              <input required value={form.location} onChange={set("location")} placeholder="City" />
            </label>
            <label className="field"><span>Employment type</span>
              <select value={form.employment_type} onChange={set("employment_type")}>
                {Object.entries(EMPLOYMENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="field"><span>Work mode</span>
              <select value={form.work_mode} onChange={set("work_mode")}>
                {Object.entries(WORK_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Pay and experience</h2>
          <div className="grid-3">
            <label className="field"><span>Minimum salary (yearly)</span>
              <input type="number" min={0} step={10000} value={form.salary_min} onChange={set("salary_min")} placeholder="600000" />
            </label>
            <label className="field"><span>Maximum salary (yearly)</span>
              <input type="number" min={0} step={10000} value={form.salary_max} onChange={set("salary_max")} placeholder="900000" />
            </label>
            <label className="field"><span>Currency</span>
              <select value={form.salary_currency} onChange={set("salary_currency")}>
                <option>INR</option><option>USD</option><option>EUR</option>
              </select>
            </label>
          </div>
          <div className="grid-2">
            <label className="field"><span>Minimum experience (years)</span>
              <input type="number" min={0} max={50} value={form.experience_min} onChange={set("experience_min")} />
            </label>
            <label className="field"><span>Maximum experience <em>(optional)</em></span>
              <input type="number" min={0} max={50} value={form.experience_max} onChange={set("experience_max")} />
            </label>
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Hiring</h2>
          <div className="grid-2">
            <label className="field"><span>Openings</span>
              <input type="number" min={1} value={form.openings} onChange={set("openings")} />
            </label>
            <label className="field"><span>Application deadline <em>(optional)</em></span>
              <input type="date" min={todayISO()} value={form.application_deadline} onChange={set("application_deadline")} />
              <small className="hint">After this date the job is hidden from search and stops taking applications.</small>
            </label>
          </div>
          <label className="check">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Accept applications now
          </label>
        </section>

        <div className="form-actions sticky-actions">
          <Link to="/recruiter/jobs" className="btn btn-ghost">Cancel</Link>
          <button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Post job"}</button>
        </div>
      </form>
    </div>
  );
}
