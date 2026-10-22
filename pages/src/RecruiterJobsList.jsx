import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./RecruiterJobsList.css";

function formatSalary(range) {
  if (!range) return "";
  return `$${range.min.toLocaleString()} - $${range.max.toLocaleString()}`;
}

function RecruiterJobsList() {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/jobs/mine", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((data) => {
        if (data.jobs) setJobs(data.jobs);
        else setError(data.message || "Could not load your postings.");
      })
      .catch(() => setError("Could not reach the server."));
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
    setJobs(jobs.map((job) => (job.id === jobId ? data.job : job)));
  };

  return (
    <div className="rjl-page">
      <div className="rjl-header">
        <h1>My job postings</h1>
        <Link to="/recruiter/jobs/new" className="rjl-new">
          + New posting
        </Link>
      </div>

      {error && <p className="rjl-error">{error}</p>}
      {jobs.length === 0 && !error && <p>You have no postings yet.</p>}

      {jobs.map((job) => (
        <div className="rjl-card" key={job.id}>
          <div>
            <h2>{job.title}</h2>
            <p>
              {job.company} · {job.location} · {job.type}
            </p>
            <p>
              {formatSalary(job.salaryRange)} · Deadline: {job.deadline}
            </p>
          </div>

          <div className="rjl-actions">
            <span className={`rjl-badge ${job.status}`}>{job.status}</span>
            {job.status === "open" && (
              <>
                <Link to={`/recruiter/jobs/${job.id}/edit`}>Edit</Link>
                <button onClick={() => handleClose(job.id)}>Close</button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default RecruiterJobsList;