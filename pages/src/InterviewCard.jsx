import { useState } from "react";
import "./InterviewPanels.css";
import { answerInterview, calendarUrl } from "./utils/interviewActions";
import {
  formatInterviewDate, isUpcoming, meetingLink, responseLabel,
} from "./utils/interviewFormat";

// Job seeker card for one interview invitation: details, Accept / Decline, and "Add to calendar".
// onAnswered gets the updated interview from the server.
function InterviewCard({ application, onAnswered, request = fetch }) {
  const interview = application.interview;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!interview) {
    return null;
  }

  const upcoming = isUpcoming(interview);
  const link = meetingLink(interview.location);

  async function answer(choice) {
    setError("");
    setSaving(true);
    try {
      const result = await answerInterview(application.id, choice, request);
      onAnswered(application.id, result.interview);
    } catch (answerError) {
      setError(answerError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="iv-panel" data-testid="interview-card">
      <h4>Interview invitation</h4>
      <p className="iv-meta">
        <span className="iv-when">{formatInterviewDate(interview.scheduledAt)}</span>
        {" · "}{interview.durationMinutes} min{" · "}
        <span className={`iv-badge ${interview.response}`}>{responseLabel(interview)}</span>
      </p>
      <p className="iv-meta">
        Where: {link ? <a href={link} target="_blank" rel="noreferrer">{interview.location}</a> : interview.location}
      </p>
      {interview.message && <p className="iv-meta">Message from the recruiter: {interview.message}</p>}

      <div className="iv-actions">
        <button type="button"
          className={interview.response === "accepted" ? "active-accept" : ""}
          aria-pressed={interview.response === "accepted"}
          disabled={saving || !upcoming}
          onClick={() => answer("accepted")}>
          Accept
        </button>
        <button type="button"
          className={interview.response === "declined" ? "active-decline" : ""}
          aria-pressed={interview.response === "declined"}
          disabled={saving || !upcoming}
          onClick={() => answer("declined")}>
          Decline
        </button>
        <a href={calendarUrl(application.id)} download="interview.ics">Add to calendar</a>
      </div>

      {!upcoming && <p className="iv-meta">This interview has already taken place.</p>}
      {error && <p className="iv-error" role="alert">{error}</p>}
    </div>
  );
}

export default InterviewCard;
