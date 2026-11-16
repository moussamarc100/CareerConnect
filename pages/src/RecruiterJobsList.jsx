import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import RecruiterLayout from "./RecruiterLayout";
import "./RecruiterJobsList.css";

function formatSalary(range) {
  if (!range) return "";
  return `$${range.min.toLocaleString()} – $${range.max.toLocaleString()}`;
}

function formatDeadline(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-CA", { dateStyle: "medium" });
}

function RecruiterJobsList() {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/jobs/mine", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((data) => {
        if (data.jobs) setJobs(data.jobs);
        else setError(data.message || "Could not load your postings.");
      })
      .catch(() => setError("Could not reach the server."))
      .finally(() => setLoading(false));
  }, []);

  const handleClose = async (jobId) => {
    if (!window.confirm("Close this posting? It will disappear from job search.")) return;

    const res = await fetch(`/api/jobs/${jobId}/close`, {
      method: "PATCH",
      credentials: "same-origin",
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.message || "Could not close the posting.");
      return;
    }
    // Keep the counts from the list: the PATCH response only returns the posting itself.
    setJobs(jobs.map((job) => (job.id === jobId ? { ...job, ...data.job } : job)));
  };

  return (
    <RecruiterLayout>
      <div className="jl-head">
        <div>
          <h1 className="rt-title">My job postings</h1>
          <p className="rt-sub">Create, edit and close your postings, and review who applied.</p>
        </div>
        <Link to="/recruiter/jobs/new" className="rt-btn">
          + New posting
        </Link>
      </div>

      {error && <div className="jl-error">{error}</div>}

      {loading ? (
        <div className="jl-list">
          <div className="jl-skeleton" />
          <div className="jl-skeleton" />
        </div>
      ) : jobs.length === 0 && !error ? (
        <div className="jl-empty">
          <h2>No postings yet</h2>
          <p>Create your first job posting to start receiving applications.</p>
          <Link to="/recruiter/jobs/new" className="rt-btn">
            Create a posting
          </Link>
        </div>
      ) : (
        <div className="jl-list">
          {jobs.map((job) => (
            <article className="jl-card" key={job.id}>
              <div className="jl-main">
                <div className="jl-title-row">
                  <h2>{job.title}</h2>
                  <span className={`rt-pill ${job.status}`}>{job.status}</span>
                </div>

                <div className="jl-tags">
                  <span>{job.company}</span>
                  <span>{job.location}</span>
                  <span>{job.type}</span>
                </div>

                <p className="jl-meta">
                  <strong>{formatSalary(job.salaryRange)}</strong>
                  <span>Deadline: {formatDeadline(job.deadline)}</span>
                </p>

                <p className="jl-counts">
                  <span>
                    <strong>{job.applicationCount ?? 0}</strong>{" "}
                    {job.applicationCount === 1 ? "application" : "applications"}
                  </span>
                  <span className={job.appliedCount > 0 ? "jl-awaiting" : ""}>
                    <strong>{job.appliedCount ?? 0}</strong> awaiting review
                  </span>
                </p>
              </div>

              <div className="jl-actions">
                <Link to={`/recruiter/jobs/${job.id}/applicants`} className="rt-btn rt-btn-sm">
                  Applicants
                </Link>
                {job.status === "open" && (
                  <>
                    <Link
                      to={`/recruiter/jobs/${job.id}/edit`}
                      className="rt-btn rt-btn-outline rt-btn-sm"
                    >
                      Edit
                    </Link>
                    <button
                      className="rt-btn rt-btn-danger rt-btn-sm"
                      onClick={() => handleClose(job.id)}
                    >
                      Close
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </RecruiterLayout>
  );
}

export default RecruiterJobsList;