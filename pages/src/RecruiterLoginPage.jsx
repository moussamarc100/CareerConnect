import { useState } from "react";
import "./RecruiterLoginPage.css";
import { Link, useNavigate } from "react-router-dom";

function RecruiterLoginPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password) {
      setErrorMessage("Please fill in both fields.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    try {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    body: JSON.stringify(formData),
  });

  const result = await response.json();

  if (!response.ok) {
    setErrorMessage(result.message);
    return;
  }

  //window.alert("Logged in successfully!");
  navigate(result.user.role === "employer" ? "/recruiter/profile" : "/profile");

} catch (error) {
  setErrorMessage("Could not reach the server. Please try again.");
} finally {
  setIsSubmitting(false);
}
  };

  return (
    <div className="rec-login-page">
      <div className="rec-login-form-section">
        <div className="rec-login-form-wrapper">
          <h1 className="rec-login-title">CareerConnect</h1>
          <p className="rec-login-subtitle">Recruiter access. Welcome back.</p>

          <form onSubmit={handleSubmit} className="rec-login-form">
            <label htmlFor="email" className="rec-login-label">Work Email</label>
            <div className="input-wrapper">
              <span className="input-icon"><MailIcon /></span>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="rec-login-input"
                placeholder="you@company.com"
              />
            </div>

            <label htmlFor="password" className="rec-login-label">Password</label>
            <div className="input-wrapper">
              <span className="input-icon"><LockIcon /></span>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="rec-login-input"
                placeholder="••••••••"
              />
            </div>

            {errorMessage && <p className="rec-login-error">{errorMessage}</p>}

            <button type="submit" className="rec-login-button" disabled={isSubmitting}>
              {isSubmitting ? "Logging in..." : "Log in"}
            </button>
          </form>

          <p className="rec-login-footer">
            Don't have a recruiter account? <Link to="/recruiter/register">Sign up</Link>
          </p>
          <p className="rec-login-footer-secondary">
            Looking for a job instead? <Link to="/login">Job seeker login</Link>
          </p>
        </div>
      </div>

      <div className="rec-login-visual-section">
        <div className="visual-content">
          <h2 className="visual-heading">Hire the right people, faster.</h2>
          <p className="visual-subheading">
            CareerConnect helps you post jobs, manage applicants, and move
            candidates through your pipeline in one place.
          </p>

          <div className="feature-list">
            {[
              { icon: <PostIcon />, title: "Post job openings", text: "Publish and manage listings in minutes." },
              { icon: <ApplicantsIcon />, title: "Review applicants", text: "See every candidate who applied, organized." },
              { icon: <PipelineIcon />, title: "Track hiring stages", text: "Move candidates from applied to hired." },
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

function PipelineIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="5" cy="12" r="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <circle cx="19" cy="12" r="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <line x1="7" y1="12" x2="10" y2="12" stroke="#3FB6A8" strokeWidth="1.5" />
      <line x1="14" y1="12" x2="17" y2="12" stroke="#3FB6A8" strokeWidth="1.5" />
    </svg>
  );
}

export default RecruiterLoginPage;