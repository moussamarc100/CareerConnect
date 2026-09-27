import React, { useState, ChangeEvent, FormEvent } from 'react';
import './RecruiterProfileManagement.css';

interface RecruiterProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  companyName: string;
  companyWebsite: string;
  industry: string;
  companySize: string;
  companyBio: string;
}

const RecruiterProfileManagement: React.FC = () => {
  const [profile, setProfile] = useState<RecruiterProfile>({
    firstName: 'Amina',
    lastName: 'Khoury',
    email: 'amina.khoury@example.com',
    phone: '(514) 555-0142',
    jobTitle: 'Technical Recruiter',
    companyName: 'NovaTech Solutions',
    companyWebsite: 'https://novatechsolutions.com',
    industry: 'Software & IT Services',
    companySize: '51-200 employees',
    companyBio: 'NovaTech Solutions builds cloud infrastructure tools for mid-market enterprises. We hire year-round for engineering and product roles.'
  });

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      alert('Recruiter profile and company details updated successfully!');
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
              <p>{profile.jobTitle} · {profile.companyName}</p>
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
            <h1>Recruiter Profile</h1>
            <p>Manage your recruiter account and company information for job postings.</p>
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
                  <label htmlFor="email">Work Email</label>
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

                <div className="input-group full-width">
                  <label htmlFor="jobTitle">Job Title</label>
                  <input
                    type="text"
                    id="jobTitle"
                    name="jobTitle"
                    value={profile.jobTitle}
                    onChange={handleInputChange}
                  />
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
                </div>

                <div className="input-group">
                  <label htmlFor="companyWebsite">Company Website</label>
                  <input
                    type="url"
                    id="companyWebsite"
                    name="companyWebsite"
                    value={profile.companyWebsite}
                    onChange={handleInputChange}
                  />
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
                </div>

                <div className="input-group">
                  <label htmlFor="companySize">Company Size</label>
                  <select
                    id="companySize"
                    name="companySize"
                    value={profile.companySize}
                    onChange={handleInputChange}
                  >
                    <option value="1-10 employees">1-10 employees</option>
                    <option value="11-50 employees">11-50 employees</option>
                    <option value="51-200 employees">51-200 employees</option>
                    <option value="201-500 employees">201-500 employees</option>
                    <option value="500+ employees">500+ employees</option>
                  </select>
                </div>
              </div>

              <div className="input-group full-width">
                <label htmlFor="companyBio">Company Overview</label>
                <textarea
                  id="companyBio"
                  name="companyBio"
                  rows={3}
                  value={profile.companyBio}
                  onChange={handleInputChange}
                />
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

export default RecruiterProfileManagement;
