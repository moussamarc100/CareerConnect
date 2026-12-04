import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import RecruiterLayout from "./RecruiterLayout";
import RecruiterAnalytics from "./RecruiterAnalytics";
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
  const [tab, setTab] = useState("active");
  // Changing a posting's status can change the analytics, so the chart reloads after each change.
  const [statsVersion, setStatsVersion] = useState(0);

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

  // Close, archive and reopen all send a PATCH and replace the posting with the server's copy.
  const changeStatus = async (jobId, action, question, fallbackError) => {
    if (question && !window.confirm(question)) return;
    setError("");

    try {
      const res = await fetch(`/api/jobs/${jobId}/${action}`, {
        method: "PATCH",
        credentials: "same-origin",
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || fallbackError);
        return;
      }
      // Keep the counts from the list: the PATCH response only returns the posting itself.
      setJobs((current) =>
        current.map((job) => (job.id === jobId ? { ...job, ...data.job } : job))
      );
      setStatsVersion((version) => version + 1);
    } catch {
      setError("Could not reach the server.");
    }
  };

  const handleClose = (jobId) =>
    changeStatus(jobId, "close", "Close this posting? It will disappear from job search.",
      "Could not close the posting.");

  const handleArchive = (jobId) =>
    changeStatus(jobId, "archive",
      "Archive this posting? It will leave job search, but you keep it and its applications under Archived.",
      "Could not archive the posting.");

  const handleReopen = (jobId) =>
    changeStatus(jobId, "reopen", "", "Could not reopen the posting.");

  const archivedCount = jobs.filter((job) => job.status === "archived").length;
  const shownJobs = jobs.filter((job) =>
    tab === "archived" ? job.status === "archived" : job.status !== "archived"
  );

  return (
    <RecruiterLayout>
      <div className="jl-head">
        <div>
          <h1 className="rt-title">My job postings</h1>
          <p className="rt-sub">Create, edit, close and archive your postings, and review who applied.</p>
        </div>
        <Link to="/recruiter/jobs/new" className="rt-btn">
          + New posting
        </Link>
      </div>

      {error && <div className="jl-error">{error}</div>}

      {!loading && jobs.length > 0 && <RecruiterAnalytics refreshKey={statsVersion} />}

      {!loading && jobs.length > 0 && (
        <div className="jl-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={tab === "active"}
            className={`jl-tab ${tab === "active" ? "active" : ""}`}
            onClick={() => setTab("active")}
          >
            Active <span className="jl-tab-count">{jobs.length - archivedCount}</span>
          </button>
          <button
            role="tab"
            aria-selected={tab === "archived"}
            className={`jl-tab ${tab === "archived" ? "active" : ""}`}
            onClick={() => setTab("archived")}
          >
            Archived <span className="jl-tab-count">{archivedCount}</span>
          </button>
        </div>
      )}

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
      ) : shownJobs.length === 0 && !error ? (
        <div className="jl-empty">
          <h2>{tab === "archived" ? "No archived postings" : "No active postings"}</h2>
          <p>
            {tab === "archived"
              ? "Postings you archive will stay here with their applications."
              : "All your postings are archived. Reopen one from the Archived tab or create a new one."}
          </p>
        </div>
      ) : (
        <div className="jl-list">
          {shownJobs.map((job) => (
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
                {job.status === "closed" && (
                  <button
                    className="rt-btn rt-btn-outline rt-btn-sm"
                    onClick={() => handleReopen(job.id)}
                  >
                    Reopen
                  </button>
                )}
                {job.status === "archived" ? (
                  <button
                    className="rt-btn rt-btn-outline rt-btn-sm"
                    onClick={() => handleReopen(job.id)}
                  >
                    Reopen
                  </button>
                ) : (
                  <button
                    className="rt-btn rt-btn-outline rt-btn-sm"
                    onClick={() => handleArchive(job.id)}
                  >
                    Archive
                  </button>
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