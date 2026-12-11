import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import api, { errorMessage } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import CompanyMark from "../../components/CompanyMark";
import Spinner from "../../components/Spinner";

const SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];

export default function CompanyProfile() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [form, setForm] = useState(null);
  const [companyId, setCompanyId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/companies/me").then((r) => {
      const c = r.data;
      setCompanyId(c.id);
      setForm({
        name: c.name, website: c.website || "", industry: c.industry || "", company_size: c.company_size || "",
        location: c.location || "", founded_year: c.founded_year ?? "", description: c.description || "",
      });
    }).catch((e) => toast.error(errorMessage(e)));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === "" ? null : v]));
      payload.name = form.name;
      payload.founded_year = form.founded_year ? Number(form.founded_year) : null;
      await api.put("/companies/me", payload);
      toast.success("Company profile saved");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <Spinner full />;

  return (
    <div className="container page narrow">
      {params.get("welcome") && (
        <div className="alert alert-info">
          Your recruiter account is ready. Complete your company profile so candidates know who's hiring, then <Link to="/recruiter/jobs/new">post your first job</Link>.
        </div>
      )}
      <div className="page-head">
        <div className="company-title">
          <CompanyMark name={form.name} size="lg" />
          <h1>Company profile</h1>
        </div>
        {companyId && <Link to={`/companies/${companyId}`} className="btn btn-ghost"><ExternalLink size={16} /> View public page</Link>}
      </div>

      <form className="panel" onSubmit={save}>
        <label className="field"><span>Company name</span><input required minLength={2} value={form.name} onChange={set("name")} /></label>
        <div className="grid-2">
          <label className="field"><span>Industry</span><input value={form.industry} onChange={set("industry")} placeholder="e.g. Fintech" /></label>
          <label className="field"><span>Headquarters</span><input value={form.location} onChange={set("location")} placeholder="City" /></label>
        </div>
        <div className="grid-3">
          <label className="field"><span>Company size</span>
            <select value={form.company_size} onChange={set("company_size")}>
              <option value="">Select</option>
              {SIZES.map((s) => <option key={s} value={s}>{s} employees</option>)}
            </select>
          </label>
          <label className="field"><span>Founded</span>
            <input type="number" min={1800} max={2100} value={form.founded_year} onChange={set("founded_year")} placeholder="2015" />
          </label>
          <label className="field"><span>Website</span><input type="url" value={form.website} onChange={set("website")} placeholder="https://" /></label>
        </div>
        <label className="field"><span>About the company</span>
          <textarea rows={6} value={form.description} onChange={set("description")} placeholder="What you build, who you serve, what it's like to work here" />
        </label>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save company profile"}</button>
        </div>
      </form>
    </div>
  );
}
