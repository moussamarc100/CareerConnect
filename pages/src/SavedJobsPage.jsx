import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ProfileManagement.css";
import "./JobSearchPage.css";
import "./SavedJobsPage.css";
import ApplyModal from "./ApplyModal";
import NotificationBell from "./NotificationBell";

function SavedJobsPage() {
  const [savedJobs, setSavedJobs] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const navigate = useNavigate();

  const loadSavedJobs = async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/saved-jobs", { credentials: "same-origin" });

      if (response.status === 401) {
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message);
        setSavedJobs([]);
        return;
      }

      setSavedJobs(result.savedJobs);
    } catch (error) {
      setErrorMessage("Could not reach the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSavedJobs();
  }, []);

  const handleUnsave = async (jobId) => {
    setErrorMessage("");
    try {
      const response = await fetch(`/api/saved-jobs/${jobId}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message);
        return;
      }

      setSavedJobs((prev) => prev.filter((job) => job.jobId !== jobId));
    } catch (error) {
      setErrorMessage("Could not reach the server. Please try again.");
    }
  };

  // Refresh after applying so the "Applied" tag shows up.
  const handleCloseModal = () => {
    setSelectedJob(null);
    loadSavedJobs();
  };

  const formatSalary = (range) => {
    if (!range) {
      return "Salary not specified";
    }
    return `$${range.min.toLocaleString()} - $${range.max.toLocaleString()}`;
  };

  const today = new Date().toISOString().slice(0, 10);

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
            <Link to="/recommended" className="nav-item">Recommended jobs</Link>
            <Link to="/saved-jobs" className="nav-item active">Saved jobs</Link>
            <Link to="/applications" className="nav-item">My applications</Link>
          </nav>
        </div>
      </aside>

      <main className="softqa-main-content">
        <div className="content-container">
          <div className="main-header header-with-bell">
            <div>
              <h1>Saved jobs</h1>
              <p>Jobs you saved for later. You get a reminder 3 days before a deadline if you haven't applied.</p>
            </div>
            <NotificationBell />
          </div>

          {errorMessage && <p className="jobs-error">{errorMessage}</p>}
          {isLoading && <p className="jobs-message">Loading...</p>}
          {!isLoading && !errorMessage && savedJobs.length === 0 && (
            <p className="jobs-message">
              You have no saved jobs yet. <Link to="/jobs">Find jobs</Link> and click Save.
            </p>
          )}

          <div className="jobs-results">
            {savedJobs.map((job) => {
              const deadlinePassed = Boolean(job.deadline) && today > job.deadline;
              const canApply = job.status === "open" && !job.applied && !deadlinePassed;

              return (
                <div className="card-section" key={job.jobId}>
                  <div className="card-header">
                    <h2>
                      {job.title}
                      {job.applied && <span className="saved-tag applied">Applied</span>}
                      {job.status !== "open" && <span className="saved-tag closed">Closed</span>}
                      {job.status === "open" && deadlinePassed && (
                        <span className="saved-tag closed">Deadline passed</span>
                      )}
                    </h2>
                    <p>{job.company} · {job.location} · {job.type}</p>
                  </div>
                  <p className="job-salary">{formatSalary(job.salaryRange)}</p>
                  {job.deadline && <p className="job-deadline">Apply by {job.deadline}</p>}
                  <p className="job-description">{job.description}</p>
                  <div className="form-actions jobs-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleUnsave(job.jobId)}
                    >
                      Unsave
                    </button>
                    {canApply && (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => setSelectedJob({ ...job, id: job.jobId })}
                      >
                        Apply
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {selectedJob && <ApplyModal job={selectedJob} onClose={handleCloseModal} />}
        </div>
      </main>
    </div>
  );
}

export default SavedJobsPage;
