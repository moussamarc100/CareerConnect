import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ProfileManagement.css";
import "./JobSearchPage.css";
import "./ResumeFeedback.css";
import "./RecommendedJobs.css";
import ApplyModal from "./ApplyModal";
import NotificationBell from "./NotificationBell";
import useAppliedJobs from "./useAppliedJobs";

const LEVEL_LABELS = {
  high: "Strong match",
  medium: "Good match",
  low: "Possible match",
};

function formatSalary(range) {
  if (!range) {
    return "Salary not specified";
  }
  return `$${range.min.toLocaleString()} - $${range.max.toLocaleString()}`;
}

function RecommendedJobs() {
  const navigate = useNavigate();
  const { markApplied } = useAppliedJobs();

  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [needsProfile, setNeedsProfile] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  const loadRecommendations = useCallback(
    async (refresh) => {
      setIsLoading(true);
      setErrorMessage("");
      setNeedsProfile(false);

      try {
        const response = await fetch(`/api/jobs/recommended${refresh ? "?refresh=1" : ""}`, {
          credentials: "same-origin",
        });

        if (response.status === 401) {
          navigate("/login");
          return;
        }

        const body = await response.json().catch(() => ({}));

        if (!response.ok) {
          setNeedsProfile(response.status === 400);
          setErrorMessage(body.message || "Could not load recommended jobs. Please try again.");
          return;
        }

        setResult(body);
      } catch {
        setErrorMessage("Could not reach the server. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [navigate]
  );

  useEffect(() => {
    loadRecommendations(false);
  }, [loadRecommendations]);

  const handleApplied = (jobId) => {
    markApplied(jobId);
    setResult((current) =>
      current ? { ...current, jobs: current.jobs.filter((job) => job.id !== jobId) } : current
    );
  };

  const jobs = result ? result.jobs : [];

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
            <Link to="/jobs" className="nav-item">Find jobs</Link>
            <Link to="/recommended" className="nav-item active">Recommended jobs</Link>
            <Link to="/saved-jobs" className="nav-item">Saved jobs</Link>
            <Link to="/applications" className="nav-item">My applications</Link>
          </nav>
        </div>
      </aside>

      <main className="softqa-main-content">
        <div className="content-container">
          <div className="main-header header-with-bell">
            <div>
              <h1>Recommended jobs</h1>
              <p>Open jobs ranked by how well they fit your profile and resume.</p>
            </div>
            <NotificationBell />
          </div>

          {isLoading && (
            <p className="jobs-message" role="status">
              Finding the best jobs for you... This can take up to a minute.
            </p>
          )}

          {errorMessage && (
            <div className="resume-feedback-error" role="alert">
              <span>{errorMessage}</span>
              {needsProfile ? (
                <Link to="/profile" className="btn-secondary btn-small btn-link-reset">
                  Go to my profile
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn-secondary btn-small"
                  onClick={() => loadRecommendations(false)}
                  disabled={isLoading}
                >
                  Try again
                </button>
              )}
            </div>
          )}

          {!isLoading && result && (
            <>
              <div className="recommended-toolbar">
                {result.aiGenerated && <span className="ai-badge">AI-generated</span>}
                <button
                  type="button"
                  className="btn-secondary btn-small"
                  onClick={() => loadRecommendations(true)}
                  disabled={isLoading}
                >
                  Get new recommendations
                </button>
              </div>

              {result.notice && jobs.length > 0 && (
                <p className="recommended-notice" role="status">{result.notice}</p>
              )}

              {jobs.length === 0 && (
                <div className="jobs-empty">
                  <p className="jobs-message">{result.notice || "No recommended jobs right now."}</p>
                  <Link to="/jobs" className="btn-primary btn-link-reset">Browse all jobs</Link>
                </div>
              )}

              <div className="jobs-results">
                {jobs.map((job, index) => (
                  <div className="card-section" key={job.id}>
                    <div className="card-header">
                      <h2>{index + 1}. {job.title}</h2>
                      <p>{job.company} · {job.location} · {job.type}</p>
                    </div>
                    <p>
                      <span className={`match-level match-level-${job.level}`}>
                        {LEVEL_LABELS[job.level] || "Possible match"}
                      </span>
                    </p>
                    <p className="recommended-reason">{job.reason}</p>
                    <p className="job-salary">{formatSalary(job.salaryRange)}</p>
                    {job.deadline && <p className="job-deadline">Apply by {job.deadline}</p>}
                    <div className="form-actions jobs-actions">
                      <Link to={`/jobs/${job.id}`} className="btn-secondary btn-link-reset">
                        View details
                      </Link>
                      <button type="button" className="btn-primary" onClick={() => setSelectedJob(job)}>
                        Apply
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {result.aiGenerated && jobs.length > 0 && (
                <p className="sub-text">
                  AI recommendations can be wrong. Your profile, resume text and the job list are sent to
                  Google's Gemini service to create them.
                </p>
              )}
            </>
          )}

          {selectedJob && (
            <ApplyModal
              job={selectedJob}
              onClose={() => setSelectedJob(null)}
              onApplied={handleApplied}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default RecommendedJobs;