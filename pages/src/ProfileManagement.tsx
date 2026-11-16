import React, { useState, useEffect, ChangeEvent, DragEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
// @ts-ignore CSS is loaded by the bundler; TypeScript has no CSS module declaration.
import './ProfileManagement.css';
import ResumeFeedback from './ResumeFeedback';

// Mirrors what GET /api/profile returns for an "employee" account.
interface UserProfile {
  fullName: string;
  email: string; // read-only: the server refuses edits to email
  phone: string;
  location: string;
  headline: string;
  bio: string;
  skills: string[];
  education: string;
  experience: string;
  linkedinUrl: string;
  resumeName: string; // name of the resume saved on the server
  resumeUploadedAt: string; // ISO date of the last upload (empty if none)
}

const EMPTY_PROFILE: UserProfile = {
  fullName: '',
  email: '',
  phone: '',
  location: '',
  headline: '',
  bio: '',
  skills: [],
  education: '',
  experience: '',
  linkedinUrl: '',
  resumeName: '',
  resumeUploadedAt: '',
};

const RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'];
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5MB, same limit as the server

// Returns an error message if the file can't be used as a resume, otherwise ''.
function checkResumeFile(file: File): string {
  const name = file.name.toLowerCase();
  if (!RESUME_EXTENSIONS.some(extension => name.endsWith(extension))) {
    return 'Please choose a PDF, DOC or DOCX file.';
  }
  if (file.size > MAX_RESUME_BYTES) {
    return 'The resume must be 5MB or less.';
  }
  return '';
}

// "Oct 26, 2026" (empty text if there is no valid date).
function formatUploadDate(value: string): string {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Turns whatever the server sent into a complete profile (missing fields become empty).
function normalizeProfile(data: Partial<UserProfile>): UserProfile {
  return {
    ...EMPTY_PROFILE,
    ...data,
    skills: Array.isArray(data.skills) ? data.skills : [],
  };
}

const ProfileManagement: React.FC = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<UserProfile>(EMPTY_PROFILE);
  const [savedProfile, setSavedProfile] = useState<UserProfile>(EMPTY_PROFILE); // for Cancel
  const [skillsText, setSkillsText] = useState(''); // "React, Node, SQL" while typing
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [resumeMessage, setResumeMessage] = useState('');
  const [resumeError, setResumeError] = useState('');
  const [isDeletingResume, setIsDeletingResume] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Load the logged-in user's profile once, when the page opens.
  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch('/api/profile', { credentials: 'same-origin' });

        // Not logged in (or session expired) -> back to the login page.
        if (response.status === 401) {
          navigate('/login');
          return;
        }

        const result = await response.json();

        if (!response.ok) {
          setLoadError(result.message || 'Could not load your profile.');
          return;
        }

        const loaded = normalizeProfile(result.profile);
        setProfile(loaded);
        setSavedProfile(loaded);
        setSkillsText(loaded.skills.join(', '));
      } catch {
        setLoadError('Could not reach the server. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }

    loadProfile();
  }, [navigate]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
    setSaveMessage('');
  };

  // Checks the file, then sends it to the server (first upload or replacement).
  const uploadResume = async (file: File) => {
    setResumeMessage('');
    setResumeError('');

    const problem = checkResumeFile(file);
    if (problem) {
      setResumeError(problem);
      return;
    }

    const isReplacing = profile.resumeName !== '';
    setIsUploadingResume(true);

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const response = await fetch('/api/profile/resume', {
        method: 'POST',
        credentials: 'same-origin',
        body: formData,
      });

      if (response.status === 401) {
        navigate('/login');
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setResumeError(result.message || 'Could not upload your resume.');
        return;
      }

      const saved = { resumeName: file.name, resumeUploadedAt: result.resumeUploadedAt || '' };
      setProfile(prev => ({ ...prev, ...saved }));
      setSavedProfile(prev => ({ ...prev, ...saved }));
      setResumeMessage(isReplacing ? 'Resume replaced successfully!' : 'Resume uploaded successfully!');
    } catch {
      setResumeError('Could not reach the server. Please try again.');
    } finally {
      setIsUploadingResume(false);
    }
  };

  // File picked with the file dialog (also used by the "Replace" button).
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files && input.files[0];
    if (file) {
      await uploadResume(file);
    }
    input.value = ''; // lets the user pick the same file again
  };

  // File dropped on the dropzone.
  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) {
      await uploadResume(file);
    }
  };

  const handleDeleteResume = async () => {
    const confirmed = window.confirm(
      'Delete your resume? You will need to upload a new one before you can apply to jobs.'
    );
    if (!confirmed) {
      return;
    }

    setResumeMessage('');
    setResumeError('');
    setIsDeletingResume(true);

    try {
      const response = await fetch('/api/profile/resume', {
        method: 'DELETE',
        credentials: 'same-origin',
      });

      if (response.status === 401) {
        navigate('/login');
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setResumeError(result.message || 'Could not delete your resume.');
        return;
      }

      const cleared = { resumeName: '', resumeUploadedAt: '' };
      setProfile(prev => ({ ...prev, ...cleared }));
      setSavedProfile(prev => ({ ...prev, ...cleared }));
      setResumeMessage('Resume deleted.');
    } catch {
      setResumeError('Could not reach the server. Please try again.');
    } finally {
      setIsDeletingResume(false);
    }
  };

  const handleCancel = () => {
    setProfile(savedProfile);
    setSkillsText(savedProfile.skills.join(', '));
    setFieldErrors({});
    setSaveError('');
    setSaveMessage('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    setSaveMessage('');
    setFieldErrors({});

    // Only send the fields the server allows us to edit (never email/id/role).
    const payload = {
      fullName: profile.fullName,
      phone: profile.phone,
      location: profile.location,
      headline: profile.headline,
      bio: profile.bio,
      education: profile.education,
      experience: profile.experience,
      linkedinUrl: profile.linkedinUrl,
      skills: skillsText
        .split(',')
        .map(skill => skill.trim())
        .filter(Boolean),
    };

    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        navigate('/login');
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setSaveError(result.message || 'Could not save your profile.');
        setFieldErrors(result.errors || {});
        return;
      }

      const updated = normalizeProfile(result.profile);
      setProfile(updated);
      setSavedProfile(updated);
      setSkillsText(updated.skills.join(', '));
      setSaveMessage('Profile saved successfully!');
    } catch {
      setSaveError('Could not reach the server. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    navigate('/login');
  };

  // Initials for the avatar, safe even if the name is short or empty.
  const initials =
    profile.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('') || '?';

  if (isLoading) {
    return <div style={{ padding: '2rem' }}>Loading your profile...</div>;
  }

  if (loadError) {
    return <div style={{ padding: '2rem', color: '#b00020' }}>{loadError}</div>;
  }

  return (
    <div className="softqa-split-container">
      {/* Left Navigation / Sidebar Panel */}
      <aside className="softqa-sidebar">
        <div className="brand-header">
          <div className="brand-icon">{`{...}`}</div>
          <span className="brand-name">CareerConnect</span>
        </div>

        <div className="sidebar-content">
          <div className="user-badge">
            <div className="user-avatar">
              {initials}
            </div>
            <div className="user-details">
              <h3>{profile.fullName}</h3>
              <p>{profile.headline}</p>
            </div>
          </div>

          <nav className="sidebar-nav">
            <a href="#profile" className="nav-item active">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Profile Info</span>
            </a>
            <a href="#resume" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Resume Upload</span>
            </a>
            <Link to="/jobs" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
              </svg>
              <span>Find Jobs</span>
            </Link>
            <Link to="/applications" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <span>My Applications</span>
            </Link>
          </nav>
        </div>

        <div className="sidebar-footer">
          <button type="button" className="btn-secondary" onClick={handleLogout} style={{ marginBottom: '0.75rem', width: '100%' }}>
            Log out
          </button>
          <p>© 2026 CareerConnect</p>
        </div>
      </aside>

      {/* Right Main Content Pane */}
      <main className="softqa-main-content">
        <div className="content-container">
          <header className="main-header">
            <h1>Account Profile</h1>
            <p>Update your personal information and resume for job applications.</p>
          </header>

          <form onSubmit={handleSubmit} className="profile-form">
            {/* Card 1: Personal Information */}
            <section className="card-section">
              <div className="card-header">
                <h2>Personal Information</h2>
                <p>Manage your public display details across job applications.</p>
              </div>

              <div className="form-grid">
                <div className="input-group">
                  <label htmlFor="fullName">Full Name</label>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    value={profile.fullName}
                    onChange={handleInputChange}
                    required
                  />
                  {fieldErrors.fullName && <span className="field-error">{fieldErrors.fullName}</span>}
                </div>

                <div className="input-group">
                  <label htmlFor="email">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={profile.email}
                    readOnly
                    disabled
                    title="Email cannot be changed"
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="phone">Phone Number</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={profile.phone}
                    onChange={handleInputChange}
                  />
                  {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
                </div>

                <div className="input-group">
                  <label htmlFor="location">Location</label>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    value={profile.location}
                    onChange={handleInputChange}
                  />
                  {fieldErrors.location && <span className="field-error">{fieldErrors.location}</span>}
                </div>

                <div className="input-group">
                  <label htmlFor="headline">Professional Headline</label>
                  <input
                    type="text"
                    id="headline"
                    name="headline"
                    value={profile.headline}
                    onChange={handleInputChange}
                  />
                  {fieldErrors.headline && <span className="field-error">{fieldErrors.headline}</span>}
                </div>
              </div>

              <div className="input-group full-width">
                <label htmlFor="bio">Professional Summary</label>
                <textarea
                  id="bio"
                  name="bio"
                  rows={3}
                  value={profile.bio}
                  onChange={handleInputChange}
                />
                {fieldErrors.bio && <span className="field-error">{fieldErrors.bio}</span>}
              </div>

              <div className="input-group full-width">
                <label htmlFor="linkedinUrl">LinkedIn URL</label>
                <input
                  type="url"
                  id="linkedinUrl"
                  name="linkedinUrl"
                  placeholder="https://www.linkedin.com/in/your-name"
                  value={profile.linkedinUrl}
                  onChange={handleInputChange}
                />
                {fieldErrors.linkedinUrl && <span className="field-error">{fieldErrors.linkedinUrl}</span>}
              </div>

              <div className="input-group full-width">
                <label htmlFor="skills">Skills (comma-separated)</label>
                <input
                  type="text"
                  id="skills"
                  name="skills"
                  placeholder="React, Node.js, SQL"
                  value={skillsText}
                  onChange={e => { setSkillsText(e.target.value); setSaveMessage(''); }}
                />
                {fieldErrors.skills && <span className="field-error">{fieldErrors.skills}</span>}
              </div>

              <div className="input-group full-width">
                <label htmlFor="education">Education</label>
                <textarea
                  id="education"
                  name="education"
                  rows={2}
                  value={profile.education}
                  onChange={handleInputChange}
                />
                {fieldErrors.education && <span className="field-error">{fieldErrors.education}</span>}
              </div>

              <div className="input-group full-width">
                <label htmlFor="experience">Experience</label>
                <textarea
                  id="experience"
                  name="experience"
                  rows={4}
                  value={profile.experience}
                  onChange={handleInputChange}
                />
                {fieldErrors.experience && <span className="field-error">{fieldErrors.experience}</span>}
              </div>
            </section>

            {/* Card 2: Resume Upload */}
            <section className="card-section" id="resume">
              <div className="card-header">
                <h2>Resume Document</h2>
                <p>Upload a PDF or Word document for recruiters to review. You can replace or delete it at any time.</p>
              </div>

              {/* One hidden input is used by the dropzone and by the Replace button. */}
              <input
                id="resume-upload"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden-file-input"
                disabled={isUploadingResume || isDeletingResume}
              />

              {!profile.resumeName && (
                <div
                  className={`file-dropzone${isDragging ? ' dragging' : ''}`}
                  onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                >
                  <label htmlFor="resume-upload" className="dropzone-label">
                    <div className="upload-icon-badge">
                      <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <div>
                      <span className="highlight-text">Click to upload</span> or drag and drop
                    </div>
                    <div className="sub-text">PDF, DOC, DOCX up to 5MB</div>
                  </label>
                </div>
              )}

              {profile.resumeName && (
                <div className="selected-file-banner">
                  <div className="file-info">
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <div className="file-details">
                      <span>{profile.resumeName}</span>
                      {profile.resumeUploadedAt && (
                        <span className="sub-text">Uploaded {formatUploadDate(profile.resumeUploadedAt)}</span>
                      )}
                    </div>
                  </div>
                  <div className="resume-actions">
                    <a
                      href="/api/profile/resume"
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary btn-small"
                    >
                      View
                    </a>
                    <label
                      htmlFor="resume-upload"
                      className="btn-secondary btn-small"
                      aria-disabled={isUploadingResume || isDeletingResume}
                    >
                      Replace
                    </label>
                    <button
                      type="button"
                      className="btn-secondary btn-small btn-danger"
                      onClick={handleDeleteResume}
                      disabled={isUploadingResume || isDeletingResume}
                    >
                      {isDeletingResume ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              )}

               
              {profile.resumeName && (
                <ResumeFeedback key={`${profile.resumeName}-${profile.resumeUploadedAt}`} />
              )}
              {isUploadingResume && <p className="sub-text">Uploading...</p>}
              {resumeMessage && <p style={{ color: '#1a7f37', margin: '0.75rem 0 0' }}>{resumeMessage}</p>}
              {resumeError && <p style={{ color: '#b00020', margin: '0.75rem 0 0' }}>{resumeError}</p>}
            </section>

            {/* Actions Bar */}
            {saveMessage && <p style={{ color: '#1a7f37', margin: '0 0 0.5rem' }}>{saveMessage}</p>}
            {saveError && <p style={{ color: '#b00020', margin: '0 0 0.5rem' }}>{saveError}</p>}

            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={handleCancel}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default ProfileManagement;