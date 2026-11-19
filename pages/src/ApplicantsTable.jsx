import { Fragment, useState } from "react";
import { Link, useParams } from "react-router-dom";
import RecruiterNotes from "./RecruiterNotes";
import StatusDropdown from "./StatusDropdown";
import "./InterviewPanels.css";
import { interviewSummary } from "./utils/interviewFormat";

const dateFormat = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

function getInitials(name) {
  const letters = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase());
  return letters.join("") || "?";
}

function getHue(name) {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return (sum * 37) % 360;
}

function ApplicantsTable({ applications, savingId, onStatusChange, onShortlist, onNotesSaved }) {
  const [openId, setOpenId] = useState("");
  const { id: jobId } = useParams();

  const toggleHistory = (id) => setOpenId(openId === id ? "" : id);

  return (
    <table className="ap-table">
      <thead>
        <tr>
          <th>Applicant</th>
          <th>Applied</th>
          <th>Status</th>
          <th>Resume</th>
          <th>History</th>
          <th>Shortlist</th>
          <th>Private notes</th>
        </tr>
      </thead>
      <tbody>
        {applications.map((application) => {
          const isOpen = openId === application.id;
          const hue = getHue(application.applicantName);
          const history = [...application.history].reverse();

          return (
            <Fragment key={application.id}>
              <tr>
                <td data-label="Applicant">
                  <div className="ap-person">
                    <span
                      className="ap-avatar"
                      style={{
                        background: `linear-gradient(135deg, hsl(${hue} 60% 48%), hsl(${(hue + 40) % 360} 60% 36%))`,
                      }}
                    >
                      {getInitials(application.applicantName)}
                    </span>
                    <div>
                      <Link
                        className="ap-name"
                        to={`/recruiter/jobs/${jobId}/applicants/${application.id}`}
                      >
                        {application.applicantName}
                      </Link>
                      <div className="ap-email">{application.applicantEmail}</div>
                      {application.headline && (
                        <div className="ap-headline">{application.headline}</div>
                      )}
                    </div>
                  </div>
                </td>

                <td data-label="Applied">{formatDate(application.appliedAt)}</td>

                <td data-label="Status">
                  <StatusDropdown
                    status={application.status}
                    disabled={savingId !== ""}
                    onChange={(status) => onStatusChange(application.id, status)}
                  />
                  {application.interview && application.status === "Interview" && (
                    <span className="iv-tag">Interview · {interviewSummary(application.interview)}</span>
                  )}
                </td>

                <td data-label="Resume">
                  {application.resumeUrl ? (
                    <a
                      className="ap-resume"
                      href={application.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View resume ↗
                    </a>
                  ) : (
                    <span className="ap-muted">No resume</span>
                  )}
                  {application.resumeUrl && application.resumeLabel && (
                    <span className="ap-muted" style={{ display: "block", fontSize: "0.78rem" }}>
                      {application.resumeLabel}
                    </span>
                  )}
                </td>

                <td data-label="History">
                  <button
                    className="ap-history-btn"
                    onClick={() => toggleHistory(application.id)}
                    aria-expanded={isOpen}
                  >
                    {isOpen ? "Hide" : `View (${application.history.length})`}
                  </button>
                </td>
                <td data-label="Shortlist">
                  <button type="button" className="ap-history-btn"
                    aria-pressed={application.shortlisted === true}
                    disabled={savingId !== ""}
                    onClick={() => onShortlist(application.id, !application.shortlisted)}>
                    {application.shortlisted ? "Remove from shortlist" : "Shortlist"}
                  </button>
                </td>
                <td data-label="Private notes">
                  <RecruiterNotes application={application} onSaved={onNotesSaved} />
                </td>
              </tr>

              {isOpen && (
                <tr className="ap-history-row">
                  <td colSpan={7}>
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
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

export default ApplicantsTable;