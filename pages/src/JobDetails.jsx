import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import "./ProfileManagement.css";
import "./JobSearchPage.css";
import "./SavedJobsPage.css";
import "./JobDetails.css";
import ApplyModal from "./ApplyModal";
import NotificationBell from "./NotificationBell";
import useAppliedJobs from "./useAppliedJobs";

function formatSalary(range) {
  if (!range) {
    return "Salary not specified";
  }
  return `$${range.min.toLocaleString()} - $${range.max.toLocaleString()}`;
}

function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const { appliedJobIds, markApplied } = useAppliedJobs();

  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showApply, setShowApply] = useState(false);

  // "Back to results" returns to the same search (the job list sends its filters along).
  const backLink = `/jobs${(routeLocation.state && routeLocation.state.from) || ""}`;

  // Load this job when the page opens (or when the id in the address changes).
  useEffect(() => {
    let cancelled = false;

    async function loadJob() {
      setIsLoading(true);
      setNotFound(false);
      setErrorMessage("");

      try {
        const response = await fetch(`/api/jobs/${encodeURIComponent(id)}`, {
          credentials: "same-origin",
        });

        if (response.status === 401) {
          navigate("/login");
          return;
        }

        if (cancelled) {
          return;
        }

        if (response.status === 404) {
          setNotFound(true);
          return;
        }

        const result = await response.json();

        if (!response.ok) {
          setErrorMessage(result.message || "Could not load this job.");
          return;
        }

        setJob(result.job);
      } catch {
        if (!cancelled) {
          setErrorMessage("Could not reach the server. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadJob();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const isOpen = job && job.status === "open";
  const hasApplied = job && appliedJobIds.has(job.id);

  return (
    <div className="softqa-split-container">
      <aside className="softqa-sidebar">
        <div className="brand-header">
          <span className="brand-icon">CC</span>
          <span className="brand-name">CareerConnect</span>
        </div>
        <div className="sidebar-content">
          <nav className="sidebar-nav">
            <Link to="/profile" className="nav-item">My profile</Link>
            <Link to="/jobs" className="nav-item active">Find jobs</Link>
            <Link to="/recommended" className="nav-item">Recommended jobs</Link>
            <Link to="/saved-jobs" className="nav-item">Saved jobs</Link>
            <Link to="/applications" className="nav-item">My applications</Link>
          </nav>
        </div>
      </aside>

      <main className="softqa-main-content">
        <div className="content-container">
          <div className="main-header header-with-bell">
            <div>
              <h1>Job details</h1>
              <p>Read the full description before you apply.</p>
            </div>
            <NotificationBell />
          </div>

          <Link to={backLink} className="job-back-link">← Back to results</Link>

          {isLoading && <p className="jobs-message">Loading...</p>}
          {errorMessage && <p className="jobs-error">{errorMessage}</p>}

          {notFound && (
            <section className="card-section">
              <div className="card-header">
                <h2>Job not found</h2>
                <p>This job does not exist or was removed by the recruiter.</p>
              </div>
              <div className="form-actions jobs-actions">
                <Link to="/jobs" className="btn-primary btn-link-reset">Browse all jobs</Link>
              </div>
            </section>
          )}

          {job && (
            <section className="card-section">
              <div className="card-header">
                <h2>{job.title}</h2>
                <p>{job.company}</p>
              </div>

              {!isOpen && (
                <p className="job-closed-note">This job is no longer available.</p>
              )}

              <div className="job-details-meta">
                <span>📍 {job.location}</span>
                <span>💼 {job.type}</span>
                <span>💰 {formatSalary(job.salaryRange)}</span>
                {job.deadline && <span>⏰ Apply by {job.deadline}</span>}
              </div>

              <h3 className="job-details-section-title">Job description</h3>
              <p className="job-details-description">{job.description}</p>

              <div className="form-actions jobs-actions">
                {hasApplied ? (
                  <button type="button" className="btn-secondary" disabled>
                    Applied ✓
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={!isOpen}
                    onClick={() => setShowApply(true)}
                  >
                    {isOpen ? "Apply" : "Closed"}
                  </button>
                )}
              </div>
            </section>
          )}

          {showApply && job && (
            <ApplyModal
              job={job}
              onClose={() => setShowApply(false)}
              onApplied={markApplied}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default JobDetails;
