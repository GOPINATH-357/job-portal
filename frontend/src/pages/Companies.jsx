import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Briefcase, Building2, MapPin, Search, Users, X, SlidersHorizontal } from "lucide-react";
import api, { errorMessage } from "../api/client";
import CompanyMark from "../components/CompanyMark";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";

export default function Companies() {
  const [params, setParams] = useSearchParams();
  const [companies, setCompanies] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [text, setText] = useState({ q: params.get("q") || "", location: params.get("location") || "" });
  const selected = params.getAll("industry");

  useEffect(() => {
    api.get("/companies/industries").then((r) => setIndustries(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    api.get("/companies", { params, paramsSerializer: () => params.toString() })
      .then((r) => setCompanies(r.data))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [params]);

  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    Object.entries(text).forEach(([k, v]) => (v.trim() ? next.set(k, v.trim()) : next.delete(k)));
    setParams(next);
  };

  const toggleIndustry = (value) => {
    const next = new URLSearchParams(params);
    next.delete("industry");
    (selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]).forEach((v) => next.append("industry", v));
    setParams(next);
  };

  const clearAll = () => {
    setText({ q: "", location: "" });
    setParams(new URLSearchParams());
  };

  return (
    <div className="container page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> / <span>Companies</span></nav>
      <div className="page-banner">
        <h1>Find your dream company</h1>
        <p className="muted">See who is hiring, what they do, and how many roles they have open.</p>
        <form className="banner-search" onSubmit={submit}>
          <div className="hero-input"><Search size={17} />
            <input value={text.q} onChange={(e) => setText({ ...text, q: e.target.value })} placeholder="Company name" aria-label="Company name" />
          </div>
          <div className="hero-input"><MapPin size={17} />
            <input value={text.location} onChange={(e) => setText({ ...text, location: e.target.value })} placeholder="City" aria-label="Location" />
          </div>
          <button className="btn btn-primary" type="submit"><Search size={16} /> Find companies</button>
        </form>
      </div>

      <div className="results-head">
        <p className="muted">{loading ? "Searching…" : `${companies.length} ${companies.length === 1 ? "company" : "companies"} found`}</p>
        <button className="btn btn-ghost btn-sm filters-toggle" onClick={() => setShowFilters(true)}>
          <SlidersHorizontal size={16} /> Filters {selected.length > 0 && <span className="count-pill">{selected.length}</span>}
        </button>
      </div>

      <div className="search-layout">
        <aside className={`filters ${showFilters ? "open" : ""}`}>
          <div className="filters-head">
            <h2>Filter</h2>
            {params.toString() && <button type="button" className="clear-link" onClick={clearAll}>Clear all</button>}
            <button className="icon-btn filters-close" onClick={() => setShowFilters(false)} aria-label="Close filters"><X size={20} /></button>
          </div>
          <fieldset className="check-group">
            <legend>Industry</legend>
            {industries.length === 0 && <p className="hint">Industries appear once companies add them.</p>}
            {industries.map((ind) => (
              <label key={ind} className="check">
                <input type="checkbox" checked={selected.includes(ind)} onChange={() => toggleIndustry(ind)} />
                {ind}
              </label>
            ))}
          </fieldset>
        </aside>

        <section>
          {error && <div className="alert alert-error">{error}</div>}
          {loading ? <Spinner /> : companies.length === 0 ? (
            <EmptyState icon={Building2} title="No companies match this search"
              text="Try a shorter name or remove a filter."
              action={params.toString() && <button className="btn btn-primary" onClick={clearAll}>Clear filters</button>} />
          ) : (
            <div className="job-list">
              {companies.map((c) => (
                <article key={c.id} className="company-card">
                  <CompanyMark name={c.name} size="lg" />
                  <div className="company-card-body">
                    <h3>{c.name}</h3>
                    {c.description && <p className="company-card-desc">{c.description}</p>}
                    <div className="chips">
                      {c.industry && <span className="chip chip-match">{c.industry}</span>}
                      {c.company_size && <span className="chip"><Users size={13} /> {c.company_size}</span>}
                    </div>
                    <div className="job-meta">
                      {c.location && <span><MapPin size={15} /> {c.location}</span>}
                      <span><Briefcase size={15} /> {c.open_jobs} open {c.open_jobs === 1 ? "role" : "roles"}</span>
                    </div>
                  </div>
                  <Link to={`/companies/${c.id}`} className="btn btn-primary btn-sm company-card-cta">View profile</Link>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
