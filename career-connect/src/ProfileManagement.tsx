import React, { useState, ChangeEvent, FormEvent } from 'react';
import './ProfileManagement.css';

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  bio: string;
}

const ProfileManagement: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile>({
    firstName: 'Harsh',
    lastName: 'Varma Shewraj',
    email: 'harsh.vs@example.com',
    phone: '(514) 555-0199',
    location: 'Montreal, QC',
    headline: 'Software Engineering Student',
    bio: 'Software engineering student with internship experience, currently seeking summer opportunities.'
  });

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setResumeFile(e.target.files[0]);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      alert('Profile details and resume updated successfully!');
    }, 600);
  };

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
              {profile.firstName[0]}{profile.lastName[0]}
            </div>
            <div className="user-details">
              <h3>{profile.firstName} {profile.lastName}</h3>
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
          </nav>
        </div>

        <div className="sidebar-footer">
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
                  <label htmlFor="firstName">First Name</label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={profile.firstName}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="lastName">Last Name</label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={profile.lastName}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="email">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={profile.email}
                    onChange={handleInputChange}
                    required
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
              </div>
            </section>

            {/* Card 2: Resume Upload */}
            <section className="card-section" id="resume">
              <div className="card-header">
                <h2>Resume Document</h2>
                <p>Upload a PDF or Word document for recruiters to review.</p>
              </div>

              <div className="file-dropzone">
                <input
                  id="resume-upload"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden-file-input"
                />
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

              {resumeFile && (
                <div className="selected-file-banner">
                  <div className="file-info">
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>{resumeFile.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResumeFile(null)}
                    className="remove-btn"
                  >
                    Remove
                  </button>
                </div>
              )}
            </section>

            {/* Actions Bar */}
            <div className="form-actions">
              <button type="button" className="btn-secondary">Cancel</button>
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