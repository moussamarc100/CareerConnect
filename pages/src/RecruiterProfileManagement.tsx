import NotificationBell from "./NotificationBell";
import React, { useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
// @ts-ignore CSS is loaded by the bundler; TypeScript has no CSS module declaration.
import './RecruiterProfileManagement.css';


interface RecruiterProfile {
  fullName: string;

  email: string; // read-only: the server refuses edits to email
  phone: string;
  jobTitle: string;
  companyName: string;
  website: string;
  industry: string;
  companySize: string;
  description: string;
}

const EMPTY_PROFILE: RecruiterProfile = {
  fullName: '',
  email: '',
  phone: '',
  jobTitle: '',
  companyName: '',
  website: '',
  industry: '',
  companySize: '',
  description: '',
};

// Turns whatever the server sent into a complete profile (missing fields become empty).
function normalizeProfile(data: Partial<RecruiterProfile>): RecruiterProfile {
  return { ...EMPTY_PROFILE, ...data };
}

const COMPANY_SIZES = [
  '1-10 employees',
  '11-50 employees',
  '51-200 employees',
  '201-500 employees',
  '500+ employees',
];

const RecruiterProfileManagement: React.FC = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<RecruiterProfile>(EMPTY_PROFILE);
  const [savedProfile, setSavedProfile] = useState<RecruiterProfile>(EMPTY_PROFILE); // for Cancel

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Load the logged-in recruiter's profile once, when the page opens.
  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch('/api/profile', { credentials: 'same-origin' });

        // Not logged in (or session expired) -> back to the recruiter login page.
        if (response.status === 401) {
          navigate('/recruiter/login');
          return;
        }

        const result = await response.json();

        if (!response.ok) {
          setLoadError(result.message || 'Could not load your profile.');
          return;
        }

        // A job seeker landed here -> send them to their own profile page.
        if (result.profile.role !== 'employer') {
          navigate('/profile');
          return;
        }

        const loaded = normalizeProfile(result.profile);
        setProfile(loaded);
        setSavedProfile(loaded);
      } catch {
        setLoadError('Could not reach the server. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }

    loadProfile();
  }, [navigate]);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
    setSaveMessage('');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(null);
  };

  const handleCancel = () => {
    setProfile(savedProfile);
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
      jobTitle: profile.jobTitle,
      companyName: profile.companyName,
      website: profile.website,
      industry: profile.industry,
      companySize: profile.companySize,
      description: profile.description,
    };

    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        navigate('/recruiter/login');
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
      setSaveMessage('Profile saved successfully!');
    } catch {
      setSaveError('Could not reach the server. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    navigate('/recruiter/login');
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
              <p>{[profile.jobTitle, profile.companyName].filter(Boolean).join(' · ')}</p>
            </div>
          </div>

          <nav className="sidebar-nav">
            <a href="#profile" className="nav-item active">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Recruiter Info</span>
            </a>
            <a href="#company" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2M5 21H3m2 0h9m5 0v-3.999M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 6v-3a1 1 0 011-1h1a1 1 0 011 1v3" />
              </svg>
              <span>Company Profile</span>
            </a>
            <a href="#logo" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M4 8h16M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
              </svg>
              <span>Company Logo</span>
            </a>
            {/* Job postings (same pages as the recruiter top bar) */}
            <Link to="/recruiter/jobs" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span>My Postings</span>
            </Link>
            <Link to="/recruiter/jobs/new" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>New Posting</span>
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
          <header className="main-header header-with-bell">
            <div>
            <h1>Recruiter Profile</h1>
            <p>Manage your recruiter account and company information for job postings.</p>
            </div>
            <NotificationBell />
          </header>

          <form onSubmit={handleSubmit} className="profile-form">
            {/* Card 1: Recruiter Personal Information */}
            <section className="card-section">
              <div className="card-header">
                <h2>Recruiter Information</h2>
                <p>Your public contact details shown to applicants on job postings.</p>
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
                  <label htmlFor="email">Work Email</label>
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

                <div className="input-group full-width">
                  <label htmlFor="jobTitle">Job Title</label>
                  <input
                    type="text"
                    id="jobTitle"
                    name="jobTitle"
                    value={profile.jobTitle}
                    onChange={handleInputChange}
                  />
                  {fieldErrors.jobTitle && <span className="field-error">{fieldErrors.jobTitle}</span>}
                </div>
              </div>
            </section>

            {/* Card 2: Company Profile */}
            <section className="card-section" id="company">
              <div className="card-header">
                <h2>Company Profile</h2>
                <p>This information appears on every job posting your company publishes.</p>
              </div>

              <div className="form-grid">
                <div className="input-group">
                  <label htmlFor="companyName">Company Name</label>
                  <input
                    type="text"
                    id="companyName"
                    name="companyName"
                    value={profile.companyName}
                    onChange={handleInputChange}
                    required
                  />
                  {fieldErrors.companyName && <span className="field-error">{fieldErrors.companyName}</span>}
                </div>

                <div className="input-group">
                  <label htmlFor="website">Company Website</label>
                  <input
                    type="url"
                    id="website"
                    name="website"
                    value={profile.website}
                    onChange={handleInputChange}
                  />
                  {fieldErrors.website && <span className="field-error">{fieldErrors.website}</span>}
                </div>

                <div className="input-group">
                  <label htmlFor="industry">Industry</label>
                  <input
                    type="text"
                    id="industry"
                    name="industry"
                    value={profile.industry}
                    onChange={handleInputChange}
                  />
                  {fieldErrors.industry && <span className="field-error">{fieldErrors.industry}</span>}
                </div>

                <div className="input-group">
                  <label htmlFor="companySize">Company Size</label>
                  <select
                    id="companySize"
                    name="companySize"
                    value={profile.companySize}
                    onChange={handleInputChange}
                  >
                    <option value="">Select size</option>
                    {COMPANY_SIZES.map(size => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="input-group full-width">
                <label htmlFor="description">Company Overview</label>
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  value={profile.description}
                  onChange={handleInputChange}
                />
                  {fieldErrors.description && <span className="field-error">{fieldErrors.description}</span>}
                  {fieldErrors.companySize && <span className="field-error">{fieldErrors.companySize}</span>}
              </div>
            </section>

            {/* Card 3: Company Logo Upload */}
            <section className="card-section" id="logo">
              <div className="card-header">
                <h2>Company Logo</h2>
                <p>Upload a square logo (PNG or JPG) to display on your job listings.</p>
              </div>

              <div className="file-dropzone">
                <input
                  id="logo-upload"
                  type="file"
                  accept=".png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="hidden-file-input"
                />
                <label htmlFor="logo-upload" className="dropzone-label">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Company logo preview" className="logo-preview-img" />
                  ) : (
                    <div className="upload-icon-badge">
                      <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M4 8h16M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                      </svg>
                    </div>
                  )}
                  <div>
                    <span className="highlight-text">Click to upload</span> or drag and drop
                  </div>
                  <div className="sub-text">PNG, JPG up to 2MB</div>
                </label>
              </div>

              {logoFile && (
                <div className="selected-file-banner">
                  <div className="file-info">
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M4 8h16M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                    </svg>
                    <span>{logoFile.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="remove-btn"
                  >
                    Remove
                  </button>
                </div>
              )}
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

export default RecruiterProfileManagement;