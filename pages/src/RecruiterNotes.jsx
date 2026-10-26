import { useState } from "react";

function RecruiterNotes({ application, onSaved }) {
  const [notes, setNotes] = useState(application.recruiterNotes || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSave() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/applications/${application.id}/recruiter-notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ recruiterNotes: notes }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.message || "Could not save notes.");
        return;
      }
      // Only show success after the server has saved the note.
      setNotes(result.recruiterNotes);
      onSaved(application.id, result.recruiterNotes);
      setMessage("Saved.");
    } catch {
      setMessage("Could not reach the server. Your note has not been saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ap-recruiter-notes">
      <label htmlFor={`notes-${application.id}`}>Private employer note</label>
      <textarea id={`notes-${application.id}`} value={notes} maxLength={2000}
        disabled={saving}
        onChange={event => { setNotes(event.target.value); setMessage(""); }} />
      <small>Only the owner of this job posting can see this note.</small>
      <button type="button" className="ap-history-btn" disabled={saving} onClick={handleSave}>
        {saving ? "Saving..." : "Save note"}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}

export default RecruiterNotes;
