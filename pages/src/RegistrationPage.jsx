import { useState } from "react";
import "./RegistrationPage.css";
import { Link } from "react-router-dom";
import { getPasswordProblem } from "./utils/passwordRules";

function RegistrationPage() {
  const [formData, setFormData] = useState({
    fullName: "",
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

        const passwordProblem = getPasswordProblem(formData.password);
    if (passwordProblem) {
      setErrorMessage(passwordProblem);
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
      role: "employee",
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    setErrorMessage(result.message);
    return;
  }

  window.alert("Account created! You can now log in.");
  window.location.href = "/login";
} catch (error) {
  setErrorMessage("Could not reach the server. Please try again.");
} finally {
  setIsSubmitting(false);
}
  };

  return (
    <div className="register-page">
      <div className="register-form-section">
        <div className="register-form-wrapper">
          <h1 className="register-title">CareerConnect</h1>
          <p className="register-subtitle">Create your account and start applying.</p>

          <form onSubmit={handleSubmit} className="register-form">
            <label htmlFor="fullName" className="register-label">Full Name</label>
            <div className="input-wrapper">
              <span className="input-icon"><UserIcon /></span>
              <input
                id="fullName"
                name="fullName"
                type="text"
                value={formData.fullName}
                onChange={handleChange}
                className="register-input"
                placeholder="Jane Doe"
              />
            </div>

            <label htmlFor="email" className="register-label">Email</label>
            <div className="input-wrapper">
              <span className="input-icon"><MailIcon /></span>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="register-input"
                placeholder="you@example.com"
              />
            </div>

            <label htmlFor="password" className="register-label">Password</label>
            <div className="input-wrapper">
              <span className="input-icon"><LockIcon /></span>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="register-input"
                placeholder="8+ characters, with a letter and a number"
              />
            </div>

            <label htmlFor="confirmPassword" className="register-label">Confirm Password</label>
            <div className="input-wrapper">
              <span className="input-icon"><LockIcon /></span>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="register-input"
                placeholder="Re-enter your password"
              />
            </div>

            {errorMessage && <p className="register-error">{errorMessage}</p>}

            <button type="submit" className="register-button" disabled={isSubmitting}>
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="register-footer">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
          <p className="register-footer">
            Hiring? <Link to="/recruiter/register">Create a recruiter account</Link>
          </p>
        </div>
      </div>

      <div className="register-visual-section">
        <div className="visual-content">
          <h2 className="visual-heading">Start your job search the smart way.</h2>
          <p className="visual-subheading">
            Create a profile once, and apply to opportunities faster with
            CareerConnect.
          </p>

          <div className="feature-list">
            {[
              { icon: <ResumeIcon />, title: "Build your profile", text: "Add your resume and experience once." },
              { icon: <SearchIcon />, title: "Discover opportunities", text: "Get matched with jobs that fit you." },
              { icon: <CheckIcon />, title: "Apply with one click", text: "No more retyping the same information." },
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

export default RegistrationPage;