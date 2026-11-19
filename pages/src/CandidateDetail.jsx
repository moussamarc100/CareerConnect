import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import RecruiterLayout from "./RecruiterLayout";
import StatusDropdown from "./StatusDropdown";
import RecruiterNotes from "./RecruiterNotes";
import ScheduleInterview from "./ScheduleInterview";
import "./JobApplicants.css";

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeStyle: "short" });

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

function CandidateDetail() {
  const { id, applicationId } = useParams();
  const [job, setJob] = useState(null);
  const [application, setApplication] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/jobs/${id}/applications/${applicationId}`, {
          credentials: "same-origin",
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || "Could not load the application.");
          return;
        }
        setJob(data.job);
        setApplication(data.application);
      } catch {
        setError("Could not reach the server.");
      }
    };
    load();
  }, [id, applicationId]);

  async function handleStatusChange(status) {
    setSaving(true);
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
      setApplication((current) => ({
        ...current,
        status: data.application.status,
        history: data.application.history,
      }));
      setNotice({ type: "success", text: `Status updated to ${status}.` });
    } catch {
      setNotice({ type: "error", text: "Could not reach the server." });
    } finally {
      setSaving(false);
    }
  }

  async function handleShortlist() {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/applications/${applicationId}/shortlist`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ shortlisted: !application.shortlisted }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.message || "Could not save shortlist." });
        return;
      }
      setApplication((current) => ({ ...current, shortlisted: data.shortlisted }));
    } catch {
      setNotice({ type: "error", text: "Could not reach the server." });
    } finally {
      setSaving(false);
    }
  }

  const history = application ? [...application.history].reverse() : [];

  return (
    <RecruiterLayout>
      <Link to={`/recruiter/jobs/${id}/applicants`} className="ap-back">
        ← Back to applicants
      </Link>

      {error ? (
        <div className="ap-empty">
          <h2>Something went wrong</h2>
          <p>{error}</p>
        </div>
      ) : !application ? (
        <div className="ap-card"><div className="ap-skeleton"><span /><span /><span /></div></div>
      ) : (
        <>
          <div className="ap-head">
            <div>
              <h1 className="rt-title">{application.applicantName}</h1>
              <p className="rt-sub">{application.applicantEmail}</p>
              {application.headline && <p className="rt-sub">{application.headline}</p>}
              {job && <p className="rt-sub">Applied to {job.title} · {formatDate(application.appliedAt)}</p>}
            </div>
            <StatusDropdown status={application.status} disabled={saving} onChange={handleStatusChange} />
          </div>

          {notice && <div className={`ap-notice ${notice.type}`}>{notice.text}</div>}

          <div className="ap-card" style={{ padding: 20 }}>
            <p className="ap-history-title">Cover note</p>
            <p style={{ whiteSpace: "pre-wrap" }}>
              {application.coverNote || <span className="ap-muted">No cover note.</span>}
            </p>

            <p className="ap-history-title">Resume</p>
            {application.resumeUrl ? (
              <>
                <a className="ap-resume" href={application.resumeUrl} target="_blank" rel="noreferrer">
                  View resume ↗
                </a>
                {application.resumeLabel && (
                  <span className="ap-muted"> · Sent as “{application.resumeLabel}”</span>
                )}
              </>
            ) : (
              <span className="ap-muted">No resume</span>
            )}

            <p className="ap-history-title">Interview</p>
            <ScheduleInterview
              key={application.interview ? application.interview.scheduledAt : "none"}
              application={application}
              onScheduled={(updated) =>
                setApplication((current) => ({
                  ...current,
                  status: updated.status,
                  history: updated.history,
                  interview: updated.interview,
                }))
              }
            />

            <p className="ap-history-title">Shortlist</p>
            <button type="button" className="ap-history-btn" disabled={saving} onClick={handleShortlist}>
              {application.shortlisted ? "Remove from shortlist" : "Shortlist"}
            </button>

            <p className="ap-history-title">Private notes</p>
            <RecruiterNotes
              application={application}
              onSaved={(appId, recruiterNotes) =>
                setApplication((current) => ({ ...current, recruiterNotes }))
              }
            />

            <p className="ap-history-title">Status history</p>
            <ol className="ap-timeline">
              {history.map((entry, index) => (
                <li key={`${entry.changedAt}-${index}`}>
                  <span className={`ap-dot rt-${String(entry.status).toLowerCase().replace(/\s+/g, "-")}`} />
                  <strong>{entry.status}</strong>
                  <span className="ap-muted">{formatDate(entry.changedAt)}</span>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </RecruiterLayout>
  );
}

export default CandidateDetail;