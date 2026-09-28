import { useState } from "react";
import "./RecruiterRegistration.css";
import { Link } from "react-router-dom";

function RecruiterRegistration() {
  const [formData, setFormData] = useState({
    fullName: "",
    companyName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.fullName ||
      !formData.companyName ||
      !formData.email ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setErrorMessage("Please fill in all fields.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    if (formData.password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    try {
  const response = await fetch("/api/auth/signup", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...formData,
      role: "employer",
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    setErrorMessage(result.message);
    return;
  }

  window.alert("Account created! You can now log in.");
  window.location.href = "/recruiter/login";
} catch (error) {
  setErrorMessage("Could not reach the server. Please try again.");
} finally {
  setIsSubmitting(false);
}
  };

  return (
    <div className="rec-register-page">
      <div className="rec-register-form-section">
        <div className="rec-register-form-wrapper">
          <h1 className="rec-register-title">CareerConnect</h1>
          <p className="rec-register-subtitle">Create a recruiter account for your team.</p>

          <form onSubmit={handleSubmit} className="rec-register-form">
            <label htmlFor="fullName" className="rec-register-label">Full Name</label>
            <div className="input-wrapper">
              <span className="input-icon"><UserIcon /></span>
              <input
                id="fullName"
                name="fullName"
                type="text"
                value={formData.fullName}
                onChange={handleChange}
                className="rec-register-input"
                placeholder="Jane Doe"
              />
            </div>

            <label htmlFor="companyName" className="rec-register-label">Company Name</label>
            <div className="input-wrapper">
              <span className="input-icon"><CompanyIcon /></span>
              <input
                id="companyName"
                name="companyName"
                type="text"
                value={formData.companyName}
                onChange={handleChange}
                className="rec-register-input"
                placeholder="Acme Inc."
              />
            </div>

            <label htmlFor="email" className="rec-register-label">Work Email</label>
            <div className="input-wrapper">
              <span className="input-icon"><MailIcon /></span>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="rec-register-input"
                placeholder="you@company.com"
              />
            </div>

            <label htmlFor="password" className="rec-register-label">Password</label>
            <div className="input-wrapper">
              <span className="input-icon"><LockIcon /></span>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="rec-register-input"
                placeholder="At least 8 characters"
              />
            </div>

            <label htmlFor="confirmPassword" className="rec-register-label">Confirm Password</label>
            <div className="input-wrapper">
              <span className="input-icon"><LockIcon /></span>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="rec-register-input"
                placeholder="Re-enter your password"
              />
            </div>

            {errorMessage && <p className="rec-register-error">{errorMessage}</p>}

            <button type="submit" className="rec-register-button" disabled={isSubmitting}>
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="rec-register-footer">
            Already have a recruiter account? <Link to="/recruiter/login">Log in</Link>
          </p>
          <p className="SAME-CLASS-AS-ABOVE">
            Looking for a job? <Link to="/signup">Create a job seeker account</Link>
          </p>
        </div>
      </div>

      <div className="rec-register-visual-section">
        <div className="visual-content">
          <h2 className="visual-heading">Bring your hiring online.</h2>
          <p className="visual-subheading">
            Set up your company profile and start posting jobs to reach
            qualified candidates on CareerConnect.
          </p>

          <div className="feature-list">
            {[
              { icon: <CompanyProfileIcon />, title: "Set up your company", text: "Add your company details once." },
              { icon: <PostIcon />, title: "Post your first job", text: "Reach candidates actively searching." },
              { icon: <ApplicantsIcon />, title: "Manage your team", text: "Invite teammates to review applicants." },
            ].map((feature, index) => (
              <div className="feature-item" key={index}>
                <div className="feature-icon">{feature.icon}</div>
                <div className="feature-text">
                  <p className="feature-title">{feature.title}</p>
                  <p className="feature-detail">{feature.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="8" r="3.5" stroke="#3FB6A8" strokeWidth="1.5" />
      <path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CompanyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="8" width="16" height="12" rx="1" stroke="#3FB6A8" strokeWidth="1.5" />
      <rect x="9" y="3" width="6" height="5" rx="1" stroke="#3FB6A8" strokeWidth="1.5" />
      <line x1="8" y1="13" x2="8" y2="13.01" stroke="#3FB6A8" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="12" y1="13" x2="12" y2="13.01" stroke="#3FB6A8" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="16" y1="13" x2="16" y2="13.01" stroke="#3FB6A8" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <path d="M3 6.5L12 13L21 6.5" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="11" width="14" height="9" rx="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <path d="M8 11V7.5C8 5.29 9.79 3.5 12 3.5C14.21 3.5 16 5.29 16 7.5V11" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CompanyProfileIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="8" width="16" height="12" rx="1" stroke="#3FB6A8" strokeWidth="1.5" />
      <rect x="9" y="3" width="6" height="5" rx="1" stroke="#3FB6A8" strokeWidth="1.5" />
    </svg>
  );
}

function PostIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="16" height="16" rx="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <line x1="12" y1="8" x2="12" y2="16" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="8" y1="12" x2="16" y2="12" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ApplicantsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="9" cy="8" r="3" stroke="#3FB6A8" strokeWidth="1.5" />
      <path d="M3.5 19c0-2.76 2.46-5 5.5-5s5.5 2.24 5.5 5" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="17" cy="9" r="2.2" stroke="#3FB6A8" strokeWidth="1.5" />
      <path d="M14.7 19c.2-2.1 1.7-3.7 3.6-3.7 1.6 0 2.9 1.1 3.4 2.7" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default RecruiterRegistration;