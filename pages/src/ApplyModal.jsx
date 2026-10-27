import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function ApplyModal({ job, onClose, onApplied }) {
  const [resumeName, setResumeName] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [coverNote, setCoverNote] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Find out which resume the job seeker saved in their profile.
  useEffect(() => {
    async function loadResume() {
      try {
        const response = await fetch("/api/profile", { credentials: "same-origin" });
        const result = await response.json();
        if (response.ok) {
          setResumeName(result.profile.resumeName || "");
        }
      } catch (error) {
        setErrorMessage("Could not load your profile.");
      } finally {
        setIsLoadingProfile(false);
      }
    }

    loadResume();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ jobId: job.id, coverNote }),
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message);
        return;
      }

      setConfirmation(result.message);

      if (onApplied) {
        onApplied(job.id);
      }

    } catch (error) {
      setErrorMessage("Could not reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="card-section modal-box">
        <div className="card-header">
          <h2>Apply to {job.title}</h2>
          <p>{job.company} · {job.location}</p>
        </div>

        {confirmation ? (
          <>
            <p className="modal-confirmation">{confirmation}</p>
            <p className="modal-resume">
              {job.title} at {job.company} is now in your applications with the status "Applied".
            </p>
            <div className="form-actions jobs-actions">
              <Link to="/applications" className="btn-secondary btn-link-reset">
                View my applications
              </Link>
              
              <button type="button" className="btn-primary" onClick={onClose}>Close</button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Resume</label>
              {isLoadingProfile ? (
                <p className="jobs-message">Loading...</p>
              ) : resumeName ? (
                <p className="modal-resume">{resumeName} (from your profile)</p>
              ) : (
                <p className="jobs-error">
                  You have no resume yet. <Link to="/profile">Upload one in your profile</Link> first.
                </p>
              )}
            </div>

            <div className="input-group full-width">
              <label htmlFor="coverNote">Cover note (optional)</label>
              <textarea
                id="coverNote"
                rows="5"
                maxLength="1000"
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Tell the recruiter why you are a good fit"
              />
            </div>

            {errorMessage && <p className="jobs-error">{errorMessage}</p>}

            <div className="form-actions jobs-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
              <button
                type="submit"
                className="btn-primary"
                disabled={isSubmitting || isLoadingProfile || !resumeName}
              >
                {isSubmitting ? "Submitting..." : "Submit application"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default ApplyModal;