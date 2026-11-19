import React, { useEffect, useState, ChangeEvent, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import ResumeFeedback from './ResumeFeedback';
import { checkResumeFile } from './utils/resumeFile.js';
// @ts-ignore CSS is loaded by the bundler; TypeScript has no CSS module declaration.
import './ResumeManager.css';

// One item of GET /api/profile/resumes.
export interface ResumeItem {
  id: string;
  label: string;
  fileName: string;
  uploadedAt: string;
  isPrimary: boolean;
}

const MAX_LABEL_LENGTH = 40;

function formatUploadDate(value: string): string {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });
}

const ResumeManager: React.FC = () => {
  const navigate = useNavigate();

  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [max, setMax] = useState(5);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null); // a resume being changed
  const [isUploading, setIsUploading] = useState(false);
  const [label, setLabel] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0); // changing the key empties the file input
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Every request goes through here: a lost session sends the user to the login page.
  async function send(url: string, options: RequestInit = {}) {
    const response = await fetch(url, { credentials: 'same-origin', ...options });
    if (response.status === 401) {
      navigate('/login');
      throw new Error('Your session has expired. Please log in again.');
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.message || 'Something went wrong. Please try again.');
    }
    return result;
  }

  useEffect(() => {
    async function load() {
      try {
        const result = await send('/api/profile/resumes');
        setResumes(result.resumes);
        if (result.max) setMax(result.max);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load your resumes.');
      } finally {
        setIsLoading(false);
      }
    }
    load();
    // eslint-disable-next-line
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    setMessage('');
    const chosen = e.target.files && e.target.files[0];
    if (!chosen) {
      setFile(null);
      return;
    }
    const problem = checkResumeFile(chosen);
    if (problem) {
      setError(problem);
      setFile(null);
      setFileInputKey(key => key + 1);
      return;
    }
    setFile(chosen);
  };

  const handleAdd = async () => {
    if (!file) {
      setError('Please choose a resume file first.');
      return;
    }
    setError('');
    setMessage('');
    setIsUploading(true);

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('label', label.trim());

    try {
      const result = await send('/api/profile/resumes', { method: 'POST', body: formData });
      setResumes(result.resumes);
      setLabel('');
      setFile(null);
      setFileInputKey(key => key + 1);
      setMessage(`“${result.resume.label}” was added.`);
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : 'Could not add your resume.');
    } finally {
      setIsUploading(false);
    }
  };

  // Shared by "Set as primary", "Rename" and "Delete": one request, then the new list.
  async function change(id: string, url: string, options: RequestInit, successText: string) {
    setError('');
    setMessage('');
    setBusyId(id);
    try {
      const result = await send(url, options);
      setResumes(result.resumes);
      setMessage(successText);
      return true;
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : 'Could not update your resume.');
      return false;
    } finally {
      setBusyId(null);
    }
  }

  const handleSetPrimary = (resume: ResumeItem) =>
    change(resume.id, `/api/profile/resumes/${encodeURIComponent(resume.id)}/primary`,
      { method: 'PATCH' }, `“${resume.label}” is now your primary resume.`);

  const handleDelete = (resume: ResumeItem) => {
    const confirmed = window.confirm(
      `Delete “${resume.label}”? Applications you already sent keep the copy they were sent with.`
    );
    if (!confirmed) return;
    return change(resume.id, `/api/profile/resumes/${encodeURIComponent(resume.id)}`,
      { method: 'DELETE' }, `“${resume.label}” was deleted.`);
  };

  const handleRename = async (resume: ResumeItem) => {
    const saved = await change(resume.id, `/api/profile/resumes/${encodeURIComponent(resume.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: renameValue }),
    }, 'Resume renamed.');
    if (saved) setRenamingId(null);
  };

  const isFull = resumes.length >= max;

  return (
    <div className="resume-manager">
      {isLoading ? (
        <p className="sub-text">Loading your resumes...</p>
      ) : (
        <>
          <div className="resume-add">
            <div className="input-group">
              <label htmlFor="resume-label">Resume name</label>
              <input
                id="resume-label"
                type="text"
                maxLength={MAX_LABEL_LENGTH}
                placeholder="For example: Dev CV"
                value={label}
                onChange={e => setLabel(e.target.value)}
                onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                  if (e.key === 'Enter') { e.preventDefault(); if (file) handleAdd(); }
                }}
                disabled={isUploading || isFull}
              />
            </div>
            <div className="input-group">
              <label htmlFor="resume-file">PDF, DOC or DOCX (5MB max)</label>
              <input
                key={fileInputKey}
                id="resume-file"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                disabled={isUploading || isFull}
              />
            </div>
            <button type="button" className="btn-primary" onClick={handleAdd}
              disabled={isUploading || isFull || !file}>
              {isUploading ? 'Adding...' : 'Add resume'}
            </button>
          </div>
          {isFull && (
            <p className="sub-text">
              You have {max} resumes, the maximum. Delete one to add another.
            </p>
          )}

          {resumes.length === 0 ? (
            <p className="sub-text">You have no resume yet. Add one above to start applying.</p>
          ) : (
            <ul className="resume-list">
              {resumes.map(resume => {
                const busy = busyId === resume.id;
                return (
                  <li key={resume.id} className={`resume-item${resume.isPrimary ? ' primary' : ''}`}>
                    <div className="resume-item-top">
                      <div>
                        {renamingId === resume.id ? (
                          <div className="resume-rename">
                            <input
                              aria-label="New resume name"
                              value={renameValue}
                              maxLength={MAX_LABEL_LENGTH}
                              onChange={e => setRenameValue(e.target.value)}
                              onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                                // Enter must not submit the whole profile form.
                                if (e.key === 'Enter') { e.preventDefault(); handleRename(resume); }
                                if (e.key === 'Escape') setRenamingId(null);
                              }}
                              autoFocus
                            />
                            <button type="button" className="btn-primary btn-small" disabled={busy}
                              onClick={() => handleRename(resume)}>
                              Save
                            </button>
                            <button type="button" className="btn-secondary btn-small" onClick={() => setRenamingId(null)}>
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="resume-item-name">
                            <span>{resume.label}</span>
                            {resume.isPrimary && <span className="resume-primary-badge">Primary</span>}
                          </div>
                        )}
                        <div className="sub-text">
                          {resume.fileName}
                          {formatUploadDate(resume.uploadedAt) && ` · Uploaded ${formatUploadDate(resume.uploadedAt)}`}
                        </div>
                      </div>

                      <div className="resume-actions">
                        <a
                          href={`/api/profile/resumes/${encodeURIComponent(resume.id)}/file`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary btn-small"
                        >
                          View
                        </a>
                        {!resume.isPrimary && (
                          <button type="button" className="btn-secondary btn-small" disabled={busy}
                            onClick={() => handleSetPrimary(resume)}>
                            Set as primary
                          </button>
                        )}
                        <button type="button" className="btn-secondary btn-small" disabled={busy}
                          onClick={() => { setRenamingId(resume.id); setRenameValue(resume.label); }}>
                          Rename
                        </button>
                        <button type="button" className="btn-secondary btn-small btn-danger" disabled={busy}
                          onClick={() => handleDelete(resume)}>
                          {busy ? 'Working...' : 'Delete'}
                        </button>
                      </div>
                    </div>

                    {/* US-30 feedback, for this exact resume. */}
                    <ResumeFeedback resumeId={resume.id} resumeLabel={resume.label} />
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {message && <p className="resume-message" role="status">{message}</p>}
      {error && <p className="resume-error" role="alert">{error}</p>}
    </div>
  );
};

export default ResumeManager;
