import { useState } from "react";
import "./InterviewPanels.css";
import { scheduleInterview } from "./utils/interviewActions";
import {
  formatInterviewDate, isoToLocalInput, localInputToIso, meetingLink, responseLabel,
} from "./utils/interviewFormat";

const DURATIONS = [15, 30, 45, 60, 90, 120];
// An interview cannot be scheduled once the application is decided or withdrawn.
const CLOSED_STATUSES = ["Offered", "Rejected", "Withdrawn"];

// Recruiter panel on the candidate page: shows the current interview and lets the recruiter
// schedule or reschedule it. onScheduled gets { status, history, interview } from the server.
function ScheduleInterview({ application, onScheduled, request = fetch }) {
  const existing = application.interview;
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState(existing ? isoToLocalInput(existing.scheduledAt) : "");
  const [duration, setDuration] = useState(existing ? existing.durationMinutes : 60);
  const [location, setLocation] = useState(existing ? existing.location : "");
  const [message, setMessage] = useState(existing ? existing.message : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const closed = CLOSED_STATUSES.includes(application.status);
  const link = existing ? meetingLink(existing.location) : "";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const scheduledAt = localInputToIso(when);
    if (!scheduledAt) {
      setError("Please choose the date and time of the interview.");
      return;
    }
    if (new Date(scheduledAt).getTime() <= Date.now()) {
      setError("The interview must be in the future.");
      return;
    }
    if (!location.trim()) {
      setError("Please add a location or a meeting link.");
      return;
    }

    setSaving(true);
    try {
      const result = await scheduleInterview(
        application.id,
        { scheduledAt, durationMinutes: Number(duration), location: location.trim(), message: message.trim() },
        request
      );
      setSuccess(result.message);
      setOpen(false);
      onScheduled(result.application);
    } catch (scheduleError) {
      setError(scheduleError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="iv-panel" data-testid="schedule-interview">
      <h3>Interview</h3>

      {existing ? (
        <>
          <p className="iv-meta">
            <span className="iv-when">{formatInterviewDate(existing.scheduledAt)}</span>
            {" · "}{existing.durationMinutes} min{" · "}
            <span className={`iv-badge ${existing.response}`}>{responseLabel(existing)}</span>
          </p>
          <p className="iv-meta">
            Where: {link ? <a href={link} target="_blank" rel="noreferrer">{existing.location}</a> : existing.location}
          </p>
          {existing.message && <p className="iv-meta">Message: {existing.message}</p>}
        </>
      ) : (
        <p className="iv-meta">No interview scheduled yet.</p>
      )}

      {closed ? (
        <p className="iv-meta">Interviews cannot be scheduled while the application is {application.status}.</p>
      ) : !open ? (
        <div className="iv-actions">
          <button type="button" className="primary" onClick={() => { setOpen(true); setSuccess(""); }}>
            {existing ? "Reschedule interview" : "Schedule interview"}
          </button>
        </div>
      ) : (
        <form className="iv-form" onSubmit={handleSubmit}>
          <div className="iv-row">
            <div className="iv-field">
              <label htmlFor="iv-when">Date and time</label>
              <input id="iv-when" type="datetime-local" value={when}
                min={isoToLocalInput(new Date().toISOString())}
                onChange={(e) => setWhen(e.target.value)} required />
            </div>
            <div className="iv-field">
              <label htmlFor="iv-duration">Duration</label>
              <select id="iv-duration" value={duration} onChange={(e) => setDuration(e.target.value)}>
                {DURATIONS.map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}
              </select>
            </div>
          </div>
          <div className="iv-field">
            <label htmlFor="iv-location">Location or meeting link</label>
            <input id="iv-location" type="text" maxLength={200} value={location}
              placeholder="https://meet.example.com/abc or Room H-537"
              onChange={(e) => setLocation(e.target.value)} required />
          </div>
          <div className="iv-field">
            <label htmlFor="iv-message">Message to the candidate (optional)</label>
            <textarea id="iv-message" rows={3} maxLength={500} value={message}
              onChange={(e) => setMessage(e.target.value)} />
          </div>
          <div className="iv-actions">
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "Sending..." : existing ? "Send new time" : "Send invitation"}
            </button>
            <button type="button" disabled={saving} onClick={() => { setOpen(false); setError(""); }}>Cancel</button>
          </div>
        </form>
      )}

      {error && <p className="iv-error" role="alert">{error}</p>}
      {success && <p className="iv-success" role="status">{success}</p>}
    </div>
  );
}

export default ScheduleInterview;
