import { useState, useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import RecruiterLayout from "./RecruiterLayout";
import ApplicantsTable from "./ApplicantsTable";
import "./JobApplicants.css";

const FILTERS = ["All", "Applied", "Interview", "Offered", "Rejected"];

function JobApplicants() {
  const { id } = useParams();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState("All");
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

  const visible =
    filter === "All" ? applications : applications.filter((app) => app.status === filter);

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
                <h2>{applications.length === 0 ? "No applicants yet" : "No applicants in this status"}</h2>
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
              />
            )}
          </div>
        </>
      )}
    </RecruiterLayout>
  );
}

export default JobApplicants;