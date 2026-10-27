import { useState, useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import RecruiterLayout from "./RecruiterLayout";
import ApplicantsTable from "./ApplicantsTable";
import "./JobApplicants.css";

const FILTERS = ["All", "Applied", "Under Review", "Interview", "Offered", "Rejected"];

function JobApplicants() {
  const { id } = useParams();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState("All");
  const [shortlistedOnly, setShortlistedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [savingId, setSavingId] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/jobs/${id}/applications`, {
          credentials: "same-origin",
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || "Could not load applicants.");
          return;
        }
        setJob(data.job);
        setApplications(data.applications);
      } catch {
        setError("Could not reach the server.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const counts = useMemo(() => {
    const result = { All: applications.length };
    FILTERS.slice(1).forEach((name) => {
      result[name] = applications.filter((app) => app.status === name).length;
    });
    return result;
  }, [applications]);

  // Combine the status filter with the shortlist filter.
  const visible = applications.filter((app) =>
    (filter === "All" || app.status === filter) && (!shortlistedOnly || app.shortlisted)
  );

  const handleStatusChange = async (applicationId, status) => {
    setSavingId(applicationId);
    setNotice(null);

    try {
      const res = await fetch(`/api/applications/${applicationId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ status }),
      });
      const data = await res.json();

      if (!res.ok) {
        setNotice({ type: "error", text: data.message || "Could not update the status." });
        return;
      }

      setApplications((current) =>
        current.map((app) =>
          app.id === applicationId
            ? { ...app, status: data.application.status, history: data.application.history }
            : app
        )
      );
      setNotice({ type: "success", text: `Status updated to ${status}.` });
    } catch {
      setNotice({ type: "error", text: "Could not reach the server." });
    } finally {
      setSavingId("");
    }
  };

  async function handleShortlist(applicationId, shortlisted) {
    setSavingId(applicationId);
    setNotice(null);
    try {
      const response = await fetch(`/api/applications/${applicationId}/shortlist`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ shortlisted }),
      });
      const result = await response.json();
      if (!response.ok) {
        setNotice({ type: "error", text: result.message || "Could not save shortlist." });
        return;
      }
      setApplications(current => current.map(app =>
        app.id === applicationId ? { ...app, shortlisted: result.shortlisted } : app
      ));
    } catch {
      setNotice({ type: "error", text: "Could not reach the server." });
    } finally {
      setSavingId("");
    }
  }

  function handleNotesSaved(applicationId, recruiterNotes) {
    setApplications(current => current.map(app =>
      app.id === applicationId ? { ...app, recruiterNotes } : app
    ));
  }

  return (
    <RecruiterLayout>
      <Link to="/recruiter/jobs" className="ap-back">
        ← Back to my postings
      </Link>

      {error ? (
        <div className="ap-empty">
          <h2>Something went wrong</h2>
          <p>{error}</p>
        </div>
      ) : (
        <>
          <div className="ap-head">
            <div>
              <h1 className="rt-title">Applicants</h1>
              {job && (
                <p className="rt-sub">
                  {job.title} · {job.company} · {job.location}
                </p>
              )}
            </div>
            {job && <span className={`rt-pill ${job.status}`}>{job.status}</span>}
          </div>

          <div className="ap-filters">
            {FILTERS.map((name) => (
              <button
                key={name}
                className={`ap-chip ${filter === name ? "active" : ""}`}
                onClick={() => setFilter(name)}
              >
                {name}
                <span className="ap-chip-count">{counts[name]}</span>
              </button>
            ))}
          </div>

          <label className="ap-shortlist-filter">
            <input type="checkbox" checked={shortlistedOnly}
              onChange={event => setShortlistedOnly(event.target.checked)} />
            Show shortlisted candidates only
          </label>

          {notice && <div className={`ap-notice ${notice.type}`}>{notice.text}</div>}

          <div className="ap-card">
            {loading ? (
              <div className="ap-skeleton">
                <span />
                <span />
                <span />
              </div>
            ) : visible.length === 0 ? (
              <div className="ap-empty">
                <h2>{applications.length === 0 ? "No applicants yet" : "No applicants match these filters"}</h2>
                <p>
                  {applications.length === 0
                    ? "When candidates apply to this posting, they will show up here."
                    : "Try another filter to see the rest of your applicants."}
                </p>
              </div>
            ) : (
              <ApplicantsTable
                applications={visible}
                savingId={savingId}
                onStatusChange={handleStatusChange}
                onShortlist={handleShortlist}
                onNotesSaved={handleNotesSaved}
              />
            )}
          </div>
        </>
      )}
    </RecruiterLayout>
  );
}

export default JobApplicants;