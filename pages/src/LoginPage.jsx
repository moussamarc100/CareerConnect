import { useState } from "react";
import "./LoginPage.css";
import { Link, useNavigate } from "react-router-dom";

function LoginPage() {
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
    <div className="login-page">
      <div className="login-form-section">
        <div className="login-form-wrapper">
          <h1 className="login-title">CareerConnect</h1>
          <p className="login-subtitle">Welcome back! Let's find your next role.</p>

          <form onSubmit={handleSubmit} className="login-form">
                        <label htmlFor="email" className="login-label">Email</label>
            <div className="input-wrapper">
              <span className="input-icon"><MailIcon /></span>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="login-input"
                placeholder="janeDoe@example.com"
              />
            </div>

            <label htmlFor="password" className="login-label">Password</label>
            <div className="input-wrapper">
              <span className="input-icon"><LockIcon /></span>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="login-input"
                placeholder="••••••••"
              />
            </div>

            {errorMessage && <p className="login-error">{errorMessage}</p>}

            <button type="submit" className="login-button" disabled={isSubmitting}>
              {isSubmitting ? "Logging in..." : "Log in"}
            </button>
          </form>

          <p className="login-footer">
            Don't have an account? <Link to="/signup">Sign up</Link>
          </p>
          <p className="login-footer">
            Are you a recruiter? <Link to="/recruiter/login">Log in here</Link>
          </p>
        </div>
      </div>

      <div className="login-visual-section">
        <div className="visual-content">
          <h2 className="visual-heading">Your job search, organized.</h2>
          <p className="visual-subheading">
            CareerConnect brings your resume, applications, and interviews
            into one simple dashboard.
          </p>

          <div className="feature-list">
            {[
              { icon: <ResumeIcon />, title: "Manage your resume", text: "Upload once, reuse for every application." },
              { icon: <SearchIcon />, title: "Find the right jobs", text: "Search and filter listings that match your profile." },
              { icon: <CheckIcon />, title: "Track your progress", text: "See the status of every application at a glance." },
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

function ResumeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="3" width="14" height="18" rx="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <line x1="8" y1="8" x2="16" y2="8" stroke="#3FB6A8" strokeWidth="1.5" />
      <line x1="8" y1="12" x2="16" y2="12" stroke="#3FB6A8" strokeWidth="1.5" />
      <line x1="8" y1="16" x2="13" y2="16" stroke="#3FB6A8" strokeWidth="1.5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="6" stroke="#3FB6A8" strokeWidth="1.5" />
      <line x1="20" y1="20" x2="15.5" y2="15.5" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="#3FB6A8" strokeWidth="1.5" />
      <path d="M8 12.5L10.5 15L16 9" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <path d="M3 6.5L12 13L21 6.5" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="11" width="14" height="9" rx="2" stroke="#3FB6A8" strokeWidth="1.5" />
      <path d="M8 11V7.5C8 5.29 9.79 3.5 12 3.5C14.21 3.5 16 5.29 16 7.5V11" stroke="#3FB6A8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default LoginPage;

