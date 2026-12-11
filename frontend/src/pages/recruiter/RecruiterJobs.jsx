import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import api, { errorMessage } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import EmptyState from "../../components/EmptyState";
import Spinner from "../../components/Spinner";
import { EMPLOYMENT_TYPES, formatDate } from "../../utils/format";

export default function RecruiterJobs() {
  const toast = useToast();
  const [jobs, setJobs] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    api.get("/jobs/mine").then((r) => setJobs(r.data)).catch((e) => toast.error(errorMessage(e)));
  }, []);

  const toggle = async (job) => {
    try {
      const r = await api.patch(`/jobs/${job.id}/toggle`);
      setJobs(jobs.map((j) => (j.id === job.id ? { ...j, is_active: r.data.is_active } : j)));
      toast.success(r.data.is_active ? "Job reopened" : "Job closed to new applicants");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/jobs/${id}`);
      setJobs(jobs.filter((j) => j.id !== id));
      toast.success("Job deleted");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setConfirmDelete(null);
    }
  };

  if (!jobs) return <Spinner full />;

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1>My jobs</h1>
          <p className="muted">{jobs.filter((j) => j.is_active).length} open, {jobs.filter((j) => !j.is_active).length} closed</p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn btn-primary"><Plus size={18} /> Post a job</Link>
      </div>

      {jobs.length === 0 ? (
        <EmptyState icon={Briefcase} title="You haven't posted a job yet"
          text="Post your first role and it will show up in candidate searches right away."
          action={<Link to="/recruiter/jobs/new" className="btn btn-primary">Post a job</Link>} />
      ) : (
        <div className="table-wrap panel">
          <table className="table">
            <thead>
              <tr><th>Job</th><th>Applicants</th><th>Status</th><th>Posted</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td>
                    <strong>{j.title}</strong>
                    <small className="muted block">{j.location}, {EMPLOYMENT_TYPES[j.employment_type]}</small>
                  </td>
                  <td>
                    <Link to={`/recruiter/jobs/${j.id}/applicants`} className="applicant-link">
                      <Users size={15} /> {j.applicant_count}
                      {j.new_applicant_count > 0 && <span className="count-pill">{j.new_applicant_count} new</span>}
                    </Link>
                  </td>
                  <td>
                    <label className="switch">
                      <input type="checkbox" checked={j.is_active} onChange={() => toggle(j)} />
                      <span className="switch-ui" />
                      <span>{j.is_active ? "Open" : "Closed"}</span>
                    </label>
                  </td>
                  <td className="muted">{formatDate(j.created_at)}</td>
                  <td className="row-actions">
                    {confirmDelete === j.id ? (
                      <span className="confirm-inline">
                        Delete with its applications?
                        <button className="btn btn-danger btn-sm" onClick={() => remove(j.id)}>Delete</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(null)}>Cancel</button>
                      </span>
                    ) : (
                      <>
                        <Link to={`/jobs/${j.id}`} className="icon-btn" title="View public page"><Eye size={17} /></Link>
                        <Link to={`/recruiter/jobs/${j.id}/edit`} className="icon-btn" title="Edit"><Pencil size={17} /></Link>
                        <button className="icon-btn danger" title="Delete" onClick={() => setConfirmDelete(j.id)}><Trash2 size={17} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
