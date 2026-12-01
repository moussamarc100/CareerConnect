import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ResumeFeedback from "./ResumeFeedback";

function ApplyModal({ job, onClose, onApplied }) {
  // US-33: all of the user's resumes; the primary one is selected first.
  const [resumes, setResumes] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [coverNote, setCoverNote] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Find out which resumes the job seeker saved in their profile.
  useEffect(() => {
    async function loadResumes() {
      try {
        const response = await fetch("/api/profile/resumes", { credentials: "same-origin" });
        const result = await response.json();
        if (response.ok) {
          setResumes(result.resumes);
          const primary = result.resumes.find((resume) => resume.isPrimary) || result.resumes[0];
          setSelectedId(primary ? primary.id : "");
        }
      } catch (error) {
        setErrorMessage("Could not load your resumes.");
      } finally {
        setIsLoadingProfile(false);
      }
    }

    loadResumes();
  }, []);

  const selectedResume = resumes.find((resume) => resume.id === selectedId) || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ jobId: job.id, coverNote, resumeId: selectedId }),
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
              {selectedResume ? ` Sent with your resume “${selectedResume.label}”.` : ""}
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
              <label htmlFor="applyResume">Resume</label>
              {isLoadingProfile ? (
                <p className="jobs-message">Loading...</p>
              ) : resumes.length > 0 ? (
                <>
                  <select
                    id="applyResume"
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                  >
                    {resumes.map((resume) => (
                      <option key={resume.id} value={resume.id}>
                        {resume.label}{resume.isPrimary ? " (Primary)" : ""}
                      </option>
                    ))}
                  </select>
                  <p className="modal-resume">
                    {selectedResume ? selectedResume.fileName : ""}
                    {" · "}
                    <Link to="/profile#resume">Manage resumes</Link>
                  </p>
                  {/* US-30: AI feedback for the resume chosen above, before sending it. */}
                  {selectedResume && (
                    <ResumeFeedback
                      key={selectedResume.id}
                      resumeId={selectedResume.id}
                      resumeLabel={selectedResume.label}
                      jobId={job.id}
                    />
                  )}
                </>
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
                disabled={isSubmitting || isLoadingProfile || !selectedResume}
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