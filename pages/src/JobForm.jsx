import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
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
        setError(data.message || "Something went wrong.");
        return;
      }
      navigate("/recruiter/jobs");
    } catch {
      setError("Could not reach the server.");
    }
  };

  if (loading) return <p className="jf-loading">Loading...</p>;

  return (
    <div className="jf-page">
      <form className="jf-card" onSubmit={handleSubmit}>
        <h1>{isEdit ? "Edit job posting" : "Create a job posting"}</h1>

        <label>
          Title
          <input name="title" value={form.title} onChange={handleChange} required />
        </label>

        <label>
          Company
          <input name="company" value={form.company} onChange={handleChange} required />
        </label>

        <label>
          Location
          <input name="location" value={form.location} onChange={handleChange} required />
        </label>

        <label>
          Type
          <select name="type" value={form.type} onChange={handleChange}>
            <option>Full-time</option>
            <option>Part-time</option>
            <option>Internship</option>
            <option>Contract</option>
          </select>
        </label>

        <div className="jf-row">
          <label>
            Salary min ($)
            <input
              type="number"
              min="0"
              name="salaryMin"
              value={form.salaryMin}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Salary max ($)
            <input
              type="number"
              min="0"
              name="salaryMax"
              value={form.salaryMax}
              onChange={handleChange}
              required
            />
          </label>
        </div>

        <label>
          Description
          <textarea
            name="description"
            rows="5"
            value={form.description}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Deadline
          <input
            type="date"
            name="deadline"
            value={form.deadline}
            onChange={handleChange}
            required
          />
        </label>

        {error && <p className="jf-error">{error}</p>}

        <button type="submit" className="jf-submit">
          {isEdit ? "Save changes" : "Publish posting"}
        </button>
        <Link to="/recruiter/jobs" className="jf-cancel">
          Cancel
        </Link>
      </form>
    </div>
  );
}

export default JobForm;