import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Building2, CalendarDays, Globe, MapPin, Users } from "lucide-react";
import api, { errorMessage } from "../api/client";
import CompanyMark from "../components/CompanyMark";
import JobCard from "../components/JobCard";
import Spinner from "../components/Spinner";

export default function CompanyPage() {
  const { id } = useParams();
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get(`/companies/${id}`), api.get(`/companies/${id}/jobs`)])
      .then(([c, j]) => { setCompany(c.data); setJobs(j.data); })
      .catch((e) => setError(errorMessage(e)));
  }, [id]);

  if (error) return <div className="container page"><div className="alert alert-error">{error}</div></div>;
  if (!company) return <Spinner full />;

  return (
    <div className="container page">
      <section className="panel company-hero">
        <CompanyMark name={company.name} size="xl" />
        <div>
          <h1>{company.name}</h1>
          <div className="company-facts">
            {company.industry && <span><Building2 size={15} /> {company.industry}</span>}
            {company.location && <span><MapPin size={15} /> {company.location}</span>}
            {company.company_size && <span><Users size={15} /> {company.company_size} employees</span>}
            {company.founded_year && <span><CalendarDays size={15} /> Founded {company.founded_year}</span>}
            {company.website && <a href={company.website} target="_blank" rel="noreferrer" className="link"><Globe size={15} /> Website</a>}
          </div>
          {company.description && <p className="prose">{company.description}</p>}
        </div>
      </section>
      <div className="section-head"><h2>Open roles ({jobs.length})</h2></div>
      <div className="job-list">
        {jobs.length ? jobs.map((j) => <JobCard key={j.id} job={j} />) : <p className="muted">No open roles right now.</p>}
      </div>
    </div>
  );
}
