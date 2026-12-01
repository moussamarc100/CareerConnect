import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import "./ProfileManagement.css";
import "./JobSearchPage.css";
import "./SavedJobsPage.css";
import ApplyModal from "./ApplyModal";
import NotificationBell from "./NotificationBell";
import useAppliedJobs from "./useAppliedJobs";
import { buildSearchParams } from "./utils/jobSearchParams";

const EMPTY_FILTERS = { keyword: "", location: "", type: "", minSalary: "" };

function JobSearchPage() {
  // The filters live in the URL (/jobs?keyword=...), so "Back to results" from the
  // details page brings the user back to the same search.
  const [searchParams, setSearchParams] = useSearchParams();
  const routeLocation = useLocation();
  const initialFilters = {
    keyword: searchParams.get("keyword") || "",
    location: searchParams.get("location") || "",
    type: searchParams.get("type") || "",
    minSalary: searchParams.get("minSalary") || "",
  };
  const { appliedJobIds, markApplied } = useAppliedJobs();
  const initialPage = Number(searchParams.get("page")) || 1;
  const [filters, setFilters] = useState(initialFilters);
  // US#05-SP4: the filters of the last search (the form can be edited without searching yet).
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [jobs, setJobs] = useState([]);
  const [page, setPage] = useState(initialPage);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [savedJobIds, setSavedJobIds] = useState(new Set());
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  // Ask the backend for one page of jobs matching the given filters (US#05-SP4: paginated).
  const loadJobs = async (activeFilters, pageNumber = 1) => {
    setIsLoading(true);
    setErrorMessage("");

    const params = buildSearchParams(activeFilters, pageNumber);

    try {
      const response = await fetch(`/api/jobs?${params.toString()}`, {
        credentials: "same-origin",
      });

      if (response.status === 401) {
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message);
        setJobs([]);
        setTotal(0);
        setTotalPages(1);
        return;
      }

      setJobs(result.jobs);
      setTotal(result.total ?? result.jobs.length);
      setTotalPages(result.totalPages ?? 1);
      setPage(result.page ?? pageNumber);
    } catch (error) {
      setErrorMessage("Could not reach the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Ask the backend which jobs this user has already saved.
  const loadSavedJobIds = async () => {
    try {
      const response = await fetch("/api/saved-jobs", { credentials: "same-origin" });
      if (!response.ok) {
        return;
      }
      const result = await response.json();
      setSavedJobIds(new Set(result.savedJobs.map((saved) => saved.jobId)));
    } catch (error) {
      // The Save buttons just start as "Save" if this fails.
    }
  };

  // Show the jobs for the filters in the URL (all open jobs if there are none).
  useEffect(() => {
    loadJobs(initialFilters, initialPage);
    loadSavedJobIds();
  }, []);

  // Save or unsave a job from its card.
  const toggleSave = async (jobId) => {
    const isSaved = savedJobIds.has(jobId);
    setErrorMessage("");

    try {
      const response = await fetch(`/api/saved-jobs/${jobId}`, {
        method: isSaved ? "DELETE" : "POST",
        credentials: "same-origin",
      });

      if (response.status === 401) {
        navigate("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message);
        return;
      }

      setSavedJobIds((prev) => {
        const next = new Set(prev);
        if (isSaved) {
          next.delete(jobId);
        } else {
          next.add(jobId);
        }
        return next;
      });
    } catch (error) {
      setErrorMessage("Could not reach the server. Please try again.");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // A new search always starts again at page 1.
    setAppliedFilters(filters);
    setSearchParams(buildSearchParams(filters), { replace: true });
    loadJobs(filters, 1);
  };

  // Used by the Reset button and the "Clear filters" button in the empty state.
  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setSearchParams({}, { replace: true });
    loadJobs(EMPTY_FILTERS, 1);
  };

  // US#05-SP4: move to another page of the same search; the page is kept in the URL too.
  const goToPage = (pageNumber) => {
    setSearchParams(buildSearchParams(appliedFilters, pageNumber), { replace: true });
    loadJobs(appliedFilters, pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const formatSalary = (range) => {
    if (!range) {
      return "Salary not specified";
    }
    return `$${range.min.toLocaleString()} - $${range.max.toLocaleString()}`;
  };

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
              <h1>Find a job</h1>
              <p>Search open positions and filter by location, type and salary.</p>
            </div>
            <NotificationBell />
          </div>

          <form onSubmit={handleSubmit} className="card-section">
            <div className="form-grid">
              <div className="input-group">
                <label htmlFor="keyword">Keyword</label>
                <input
                  id="keyword"
                  name="keyword"
                  value={filters.keyword}
                  onChange={handleChange}
                  placeholder="Title, company or description"
                />
              </div>
              <div className="input-group">
                <label htmlFor="location">Location</label>
                <input
                  id="location"
                  name="location"
                  value={filters.location}
                  onChange={handleChange}
                  placeholder="Montreal, Remote..."
                />
              </div>
              <div className="input-group">
                <label htmlFor="type">Job type</label>
                <select
                  id="type"
                  name="type"
                  value={filters.type}
                  onChange={handleChange}
                >
                  <option value="">All types</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div className="input-group">
                <label htmlFor="minSalary">Minimum salary</label>
                <input
                  id="minSalary"
                  name="minSalary"
                  type="number"
                  min="0"
                  value={filters.minSalary}
                  onChange={handleChange}
                  placeholder="e.g. 50000"
                />
              </div>
            </div>
            <div className="form-actions jobs-actions">
              <button type="button" onClick={handleReset} className="btn-secondary">
                Reset
              </button>
              <button type="submit" className="btn-primary">Search</button>
            </div>
          </form>

          {errorMessage && <p className="jobs-error">{errorMessage}</p>}
          {isLoading && <p className="jobs-message">Loading...</p>}
          {!isLoading && !errorMessage && jobs.length === 0 && total === 0 && (
            <div className="jobs-empty">
              <p className="jobs-message">No jobs match your search.</p>
              <button type="button" className="btn-secondary" onClick={handleReset}>
                Clear filters
              </button>
            </div>
          )}
          {!isLoading && !errorMessage && jobs.length === 0 && total > 0 && (
            <div className="jobs-empty">
              <p className="jobs-message">There are no jobs on this page.</p>
              <button type="button" className="btn-secondary" onClick={() => goToPage(1)}>
                Back to the first page
              </button>
            </div>
          )}
          {!isLoading && !errorMessage && total > 0 && (
            <p className="jobs-count">
              {total} {total === 1 ? "job" : "jobs"} found
            </p>
          )}

          <div className="jobs-results">
            {jobs.map((job) => (
              <div className="card-section" key={job.id}>
                <div className="card-header">
                  <h2>{job.title}</h2>
                  <p>{job.company} · {job.location} · {job.type}</p>
                </div>
                <p className="job-salary">{formatSalary(job.salaryRange)}</p>
                {job.deadline && <p className="job-deadline">Apply by {job.deadline}</p>}
                <p className="job-description">{job.description}</p>
                <div className="form-actions jobs-actions">
                  <Link
                    to={`/jobs/${job.id}`}
                    state={{ from: routeLocation.search }}
                    className="btn-secondary btn-link-reset"
                  >
                    View details
                  </Link>
                  <button
                    type="button"
                    className={`btn-secondary${savedJobIds.has(job.id) ? " is-saved" : ""}`}
                    onClick={() => toggleSave(job.id)}
                    aria-pressed={savedJobIds.has(job.id)}
                  >
                    {savedJobIds.has(job.id) ? "Saved" : "Save"}
                  </button>
                  {appliedJobIds.has(job.id) ? (
                    <button type="button" className="btn-secondary" disabled>
                      Applied ✓
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setSelectedJob(job)}
                    >
                      Apply
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {!isLoading && !errorMessage && totalPages > 1 && (
            <nav className="jobs-pagination" aria-label="Search result pages">
              <button
                type="button"
                className="btn-secondary"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
              >
                Next
              </button>
            </nav>
          )}

          {selectedJob && (
            <ApplyModal
              job={selectedJob}
              onClose={() => setSelectedJob(null)}
              onApplied={markApplied}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default JobSearchPage;
