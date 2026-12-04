import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import RecruiterLayout from "./RecruiterLayout";
import "./JobForm.css";

const EMPTY_FORM = {
  title: "",
  company: "",
  location: "",
  type: "Full-time",
  salaryMin: "",
  salaryMax: "",
  description: "",
  deadline: "",
};

function JobForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    fetch("/api/jobs/mine", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((data) => {
        const job = (data.jobs || []).find((j) => j.id === id);
        if (job) {
          setForm({
            title: job.title,
            company: job.company,
            location: job.location,
            type: job.type,
            salaryMin: String(job.salaryRange.min),
            salaryMax: String(job.salaryRange.max),
            description: job.description,
            deadline: job.deadline,
          });
        } else {
          setError("Job posting not found.");
        }
      })
      .catch(() => setError("Could not reach the server."))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const body = {
      title: form.title,
      company: form.company,
      location: form.location,
      type: form.type,
      salaryRange: {
        min: Number(form.salaryMin),
        max: Number(form.salaryMax),
      },
      description: form.description,
      deadline: form.deadline,
    };

    try {
      const res = await fetch(isEdit ? `/api/jobs/${id}` : "/api/jobs", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setFieldErrors(data.errors || {});
        setError(data.message || "Something went wrong.");
        return;
      }
      navigate("/recruiter/jobs");
    } catch {
      setError("Could not reach the server.");
    }
  };

  if (loading) {
    return (
      <RecruiterLayout>
        <div className="jf-wrap">
          <div className="jf-skeleton" />
        </div>
      </RecruiterLayout>
    );
  }

  return (
    <RecruiterLayout>
      <div className="jf-wrap">
        <div className="jf-head">
          <Link to="/recruiter/jobs" className="jf-back">
            &larr; Back to my postings
          </Link>
          <h1 className="rt-title">{isEdit ? "Edit job posting" : "Create a job posting"}</h1>
          <p className="rt-sub">
            {isEdit
              ? "Update the details below. Changes are visible to job seekers as soon as you save."
              : "Fill in the details below. Your posting is visible to job seekers as soon as you publish it."}
          </p>
        </div>

        <form className="jf-card" onSubmit={handleSubmit}>
          <section className="jf-section">
            <h2 className="jf-section-title">Job details</h2>

            <div className="jf-grid">
              <label className="jf-field jf-full">
                <span className="jf-label">Job title</span>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Junior Software Developer"
                  required
                />
                {fieldErrors.title && <span className="jf-field-error">{fieldErrors.title}</span>}
              </label>

              <label className="jf-field">
                <span className="jf-label">Company</span>
                <input
                  name="company"
                  value={form.company}
                  onChange={handleChange}
                  placeholder="e.g. Acme Inc."
                  required
                />
                {fieldErrors.company && <span className="jf-field-error">{fieldErrors.company}</span>}
              </label>

              <label className="jf-field">
                <span className="jf-label">Location</span>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="e.g. Montreal, QC"
                  required
                />
                {fieldErrors.location && <span className="jf-field-error">{fieldErrors.location}</span>}
              </label>

              <label className="jf-field">
                <span className="jf-label">Job type</span>
                <select name="type" value={form.type} onChange={handleChange}>
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Internship</option>
                  <option>Contract</option>
                </select>
              </label>

              <label className="jf-field">
                <span className="jf-label">Application deadline</span>
                <input
                  type="date"
                  name="deadline"
                  value={form.deadline}
                  onChange={handleChange}
                  required
                />
                {fieldErrors.deadline && <span className="jf-field-error">{fieldErrors.deadline}</span>}
              </label>
            </div>
          </section>

          <section className="jf-section">
            <h2 className="jf-section-title">Salary range</h2>

            <div className="jf-grid">
              <label className="jf-field">
                <span className="jf-label">Minimum ($)</span>
                <input
                  type="number"
                  min="0"
                  name="salaryMin"
                  value={form.salaryMin}
                  onChange={handleChange}
                  placeholder="e.g. 45000"
                  required
                />
                {fieldErrors.salaryMin && <span className="jf-field-error">{fieldErrors.salaryMin}</span>}
              </label>

              <label className="jf-field">
                <span className="jf-label">Maximum ($)</span>
                <input
                  type="number"
                  min="0"
                  name="salaryMax"
                  value={form.salaryMax}
                  onChange={handleChange}
                  placeholder="e.g. 60000"
                  required
                />
                 {fieldErrors.salaryMax && <span className="jf-field-error">{fieldErrors.salaryMax}</span>}
              </label>
            </div>
          </section>

          <section className="jf-section">
            <h2 className="jf-section-title">Description</h2>

            <label className="jf-field">
              <span className="jf-label">What will the candidate do, and what do you expect?</span>
              <textarea
                name="description"
                rows="7"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the role, the responsibilities and the skills you are looking for."
                required
              />
              {fieldErrors.description && <span className="jf-field-error">{fieldErrors.description}</span>}
            </label>
          </section>

          {error && <p className="jf-error">{error}</p>}

          <div className="jf-actions">
            <Link to="/recruiter/jobs" className="rt-btn rt-btn-outline">
              Cancel
            </Link>
            <button type="submit" className="rt-btn">
              {isEdit ? "Save changes" : "Publish posting"}
            </button>
          </div>
        </form>
      </div>
    </RecruiterLayout>
  );
}

export default JobForm;