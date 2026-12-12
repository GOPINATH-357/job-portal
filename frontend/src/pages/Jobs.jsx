import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MapPin, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import api, { errorMessage } from "../api/client";
import JobCard from "../components/JobCard";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import { EMPLOYMENT_TYPES, WORK_MODES } from "../utils/format";

const SALARY_OPTIONS = [
  { value: "", label: "Any salary" },
  { value: "300000", label: "₹3L+ a year" },
  { value: "600000", label: "₹6L+ a year" },
  { value: "1000000", label: "₹10L+ a year" },
  { value: "1500000", label: "₹15L+ a year" },
  { value: "2500000", label: "₹25L+ a year" },
];

export default function Jobs() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ items: [], total: 0, pages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Text inputs are local until "Apply"; checkboxes/selects apply instantly
  const [text, setText] = useState({
    q: params.get("q") || "",
    skill: params.get("skill") || "",
    location: params.get("location") || "",
  });

  const types = params.getAll("employment_type");
  const modes = params.getAll("work_mode");
  const page = Number(params.get("page") || 1);

  useEffect(() => {
    setLoading(true);
    setError("");
    api.get("/jobs", { params, paramsSerializer: () => params.toString() })
      .then((r) => setData(r.data))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [params]);

  const update = (mutate) => {
    const next = new URLSearchParams(params);
    mutate(next);
    next.delete("page");
    setParams(next);
  };

  const applyText = (e) => {
    e.preventDefault();
    update((p) => Object.entries(text).forEach(([k, v]) => (v.trim() ? p.set(k, v.trim()) : p.delete(k))));
    setShowFilters(false);
  };

  const toggleMulti = (key, value) =>
    update((p) => {
      const current = p.getAll(key);
      p.delete(key);
      (current.includes(value) ? current.filter((v) => v !== value) : [...current, value]).forEach((v) => p.append(key, v));
    });

  const setSingle = (key, value) => update((p) => (value ? p.set(key, value) : p.delete(key)));

  const clearAll = () => {
    setText({ q: "", skill: "", location: "" });
    setParams(new URLSearchParams());
  };

  const goPage = (n) => {
    const next = new URLSearchParams(params);
    next.set("page", n);
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeCount = [...params.keys()].filter((k) => !["page", "sort"].includes(k)).length;
  const highlight = (params.get("skill") || "").split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <div className="container page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> / <span>Jobs</span></nav>
      <div className="page-banner">
        <h1>Find your dream job</h1>
        <p className="muted">Browse open roles, filter by what matters to you, and apply in one click.</p>
        <form className="banner-search" onSubmit={applyText}>
          <div className="hero-input"><Search size={17} />
            <input value={text.q} onChange={(e) => setText({ ...text, q: e.target.value })} placeholder="Job title, company or keyword" aria-label="Keyword" />
          </div>
          <div className="hero-input"><MapPin size={17} />
            <input value={text.location} onChange={(e) => setText({ ...text, location: e.target.value })} placeholder="City or Remote" aria-label="Location" />
          </div>
          <button className="btn btn-primary" type="submit"><Search size={16} /> Find jobs</button>
        </form>
      </div>
      <div className="results-head">
        <p className="muted">{loading ? "Searching…" : `${data.total} ${data.total === 1 ? "job" : "jobs"} found`}</p>
        <button className="btn btn-ghost btn-sm filters-toggle" onClick={() => setShowFilters(true)}>
          <SlidersHorizontal size={16} /> Filters {activeCount > 0 && <span className="count-pill">{activeCount}</span>}
        </button>
      </div>

      <div className="search-layout">
        <aside className={`filters ${showFilters ? "open" : ""}`}>
          <div className="filters-head">
            <h2>Filter</h2>
            {activeCount > 0 && <button type="button" className="clear-link" onClick={clearAll}>Clear all</button>}
            <button className="icon-btn filters-close" onClick={() => setShowFilters(false)} aria-label="Close filters"><X size={20} /></button>
          </div>
          <form onSubmit={applyText} className="filter-form">
            <label className="field"><span>Skills</span>
              <input value={text.skill} onChange={(e) => setText({ ...text, skill: e.target.value })} placeholder="e.g. Python, SQL" />
              <small className="hint">Separate several skills with commas.</small>
            </label>
            <button className="btn btn-primary btn-block" type="submit">Apply skills</button>
          </form>

          <label className="field"><span>Minimum salary</span>
            <select value={params.get("salary_min") || ""} onChange={(e) => setSingle("salary_min", e.target.value)}>
              {SALARY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>

          <fieldset className="check-group">
            <legend>Employment type</legend>
            {Object.entries(EMPLOYMENT_TYPES).map(([k, label]) => (
              <label key={k} className="check">
                <input type="checkbox" checked={types.includes(k)} onChange={() => toggleMulti("employment_type", k)} />
                {label}
              </label>
            ))}
          </fieldset>

          <fieldset className="check-group">
            <legend>Work mode</legend>
            {Object.entries(WORK_MODES).map(([k, label]) => (
              <label key={k} className="check">
                <input type="checkbox" checked={modes.includes(k)} onChange={() => toggleMulti("work_mode", k)} />
                {label}
              </label>
            ))}
          </fieldset>

          <label className="field"><span>Your experience</span>
            <select value={params.get("experience") || ""} onChange={(e) => setSingle("experience", e.target.value)}>
              <option value="">Any</option>
              {[0, 1, 2, 3, 5, 8, 10].map((y) => <option key={y} value={y}>{y === 0 ? "Fresher" : `${y} years`}</option>)}
            </select>
          </label>

        </aside>

        <section>
          <div className="results-bar">
            <label className="sort">
              Sort by
              <select value={params.get("sort") || "newest"} onChange={(e) => setSingle("sort", e.target.value === "newest" ? "" : e.target.value)}>
                <option value="newest">Newest first</option>
                <option value="salary">Highest salary</option>
              </select>
            </label>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {loading ? <Spinner /> : data.items.length === 0 ? (
            <EmptyState icon={SearchX} title="No jobs match these filters"
              text="Try fewer skills, a nearby city, or a lower salary."
              action={activeCount > 0 && <button className="btn btn-primary" onClick={clearAll}>Clear filters</button>} />
          ) : (
            <>
              <div className="job-list">
                {data.items.map((j) => <JobCard key={j.id} job={j} highlight={highlight} />)}
              </div>
              {data.pages > 1 && (
                <nav className="pagination" aria-label="Pages">
                  <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => goPage(page - 1)}>Previous</button>
                  <span>Page {page} of {data.pages}</span>
                  <button className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => goPage(page + 1)}>Next</button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
