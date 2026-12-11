import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, FileText, UploadCloud } from "lucide-react";
import api, { errorMessage, openProtectedFile } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import SkillInput from "../../components/SkillInput";
import Spinner from "../../components/Spinner";
import { formatDate } from "../../utils/format";

export default function CandidateProfile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const fileRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    api.get("/candidates/me/profile").then((r) => {
      setProfile(r.data);
      setForm({
        full_name: user.full_name,
        phone: user.phone || "",
        headline: r.data.headline || "",
        skills: r.data.skills,
        location: r.data.location || "",
        experience_years: r.data.experience_years,
        bio: r.data.bio || "",
      });
    });
  }, [user.full_name, user.phone]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await api.put("/candidates/me/profile", {
        ...form,
        phone: form.phone || null,
        experience_years: Number(form.experience_years) || 0,
      });
      setProfile(r.data);
      setUser({ ...user, full_name: form.full_name, phone: form.phone || null });
      toast.success("Profile saved");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const upload = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const r = await api.post("/candidates/me/resume", fd);
      setProfile(r.data);
      toast.success("Resume uploaded");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  if (!form) return <Spinner full />;

  return (
    <div className="container page narrow">
      {params.get("welcome") && (
        <div className="alert alert-info">
          Your account is ready. Add your skills and upload a resume, then <Link to="/jobs">start applying</Link>.
        </div>
      )}
      <div className="page-head"><h1>Profile & resume</h1></div>

      <section className="panel">
        <h2 className="panel-title">Resume</h2>
        <div
          className={`dropzone ${dragOver ? "over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); upload(e.dataTransfer.files[0]); }}
        >
          <UploadCloud size={30} />
          <p><strong>Drop your resume here</strong> or choose a file</p>
          <small className="muted">PDF, DOC or DOCX, up to 5 MB</small>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? "Uploading…" : profile.resume_filename ? "Replace resume" : "Choose file"}
          </button>
          <input ref={fileRef} type="file" hidden accept=".pdf,.doc,.docx" onChange={(e) => upload(e.target.files[0])} />
        </div>
        {profile.resume_filename && (
          <div className="resume-row">
            <FileText size={20} />
            <div>
              <strong>{profile.resume_filename}</strong>
              <small className="muted">Uploaded {formatDate(profile.resume_uploaded_at)}</small>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => openProtectedFile("/candidates/me/resume").catch((e) => toast.error(errorMessage(e)))}>
              <Download size={15} /> View
            </button>
          </div>
        )}
      </section>

      <form className="panel" onSubmit={save}>
        <h2 className="panel-title">About you</h2>
        <div className="grid-2">
          <label className="field"><span>Full name</span><input required value={form.full_name} onChange={set("full_name")} /></label>
          <label className="field"><span>Phone</span><input value={form.phone} onChange={set("phone")} /></label>
        </div>
        <label className="field"><span>Headline</span>
          <input value={form.headline} onChange={set("headline")} placeholder="e.g. Python developer with 3 years in fintech" maxLength={160} />
        </label>
        <div className="grid-2">
          <label className="field"><span>Location</span><input value={form.location} onChange={set("location")} placeholder="City" /></label>
          <label className="field"><span>Years of experience</span>
            <input type="number" min={0} max={60} value={form.experience_years} onChange={set("experience_years")} />
          </label>
        </div>
        <div className="field"><label htmlFor="cand-skills">Skills</label>
          <SkillInput id="cand-skills" value={form.skills} onChange={(skills) => setForm({ ...form, skills })} />
        </div>
        <label className="field"><span>Summary</span>
          <textarea rows={4} value={form.bio} onChange={set("bio")} placeholder="A short summary recruiters will see" />
        </label>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
        </div>
      </form>
    </div>
  );
}
