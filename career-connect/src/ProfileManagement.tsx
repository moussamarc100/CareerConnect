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
    <div className="profile-page-wrapper">
      <div className="profile-card">
        <header className="profile-header">
          <h1>Account Profile & Resume</h1>
          <p>Update your personal information and upload your latest resume for recruiters.</p>
        </header>

        <form onSubmit={handleSubmit} className="profile-form">
          <section className="form-section">
            <h2>Personal Details</h2>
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
                rows={4}
                value={profile.bio}
                onChange={handleInputChange}
              />
            </div>
          </section>

          <section className="form-section">
            <h2>Resume Upload</h2>
            <p className="section-subtext">Upload a PDF or Word document (Max 5MB).</p>

            <div className="file-dropzone">
              <input
                id="resume-upload"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden-file-input"
              />
              <label htmlFor="resume-upload" className="dropzone-label">
                <div className="upload-icon">📄</div>
                <div>
                  <span className="highlight-text">Click to browse</span> or drag & drop your resume
                </div>
                <div className="sub-text">PDF, DOC, DOCX up to 5MB</div>
              </label>
            </div>

            {resumeFile && (
              <div className="selected-file-banner">
                <span>Selected: <strong>{resumeFile.name}</strong></span>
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

          <div className="form-actions">
            <button type="button" className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileManagement;