import { useState, useEffect } from "react";
import { pipelineRows, weeklyReceived } from "./utils/recruiterAnalytics";
import "./RecruiterAnalytics.css";

function weekLabel(weekStart) {
  return new Date(`${weekStart}T00:00:00Z`).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function RecruiterAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [weeks, setWeeks] = useState(12);

  // Loaded again every time the page opens, so a new application or a status change shows up.
  useEffect(() => {
    fetch("/api/jobs/mine/stats", { credentials: "same-origin" })
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then(({ ok, body }) => {
        if (ok) setData(body);
        else setError(body.message || "Could not load your statistics.");
      })
      .catch(() => setError("Could not reach the server."));
  }, []);

  if (error) return <div className="ra-error">{error}</div>;
  if (!data) return null;

  const total = data.stats.total;

  if (total === 0) {
    return (
      <section className="ra-card">
        <h2 className="ra-title">Hiring pipeline</h2>
        <p className="ra-empty">
          No applications yet. Your pipeline and weekly activity appear here once candidates apply
          to your postings.
        </p>
      </section>
    );
  }

  const rows = pipelineRows(data.stats);
  const chart = weeklyReceived(data.appliedDates, weeks);

  return (
    <section className="ra-card">
      <h2 className="ra-title">Hiring pipeline</h2>
      <p className="ra-sub">
        {total} {total === 1 ? "application" : "applications"} across your {data.postings}{" "}
        {data.postings === 1 ? "posting" : "postings"} (withdrawn ones are not counted).
      </p>

      <div className="ra-pipeline">
        {rows.map((row) => (
          <div className="ra-stage" key={row.label}>
            <span className="ra-stage-count">{row.count}</span>
            <span className="ra-stage-label">{row.label}</span>
            <div className="ra-stage-track">
              <div className="ra-stage-fill" style={{ width: `${(row.count / total) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="ra-chart-head">
        <h3 className="ra-subtitle">Applications received per week</h3>
        <div className="ra-range" role="group" aria-label="Time range">
          {[4, 12].map((value) => (
            <button
              key={value}
              type="button"
              className={`ra-range-btn ${weeks === value ? "active" : ""}`}
              aria-pressed={weeks === value}
              onClick={() => setWeeks(value)}
            >
              {value} weeks
            </button>
          ))}
        </div>
      </div>

      {chart.total === 0 && (
        <p className="ra-empty">No applications received in the last {weeks} weeks.</p>
      )}

      <div className="ra-bars">
        {chart.weeks.map((week) => (
          <div
            className="ra-bar-col"
            key={week.weekStart}
            title={`Week of ${weekLabel(week.weekStart)}: ${week.count}`}
          >
            <span className="ra-bar-count">{week.count}</span>
            <div className="ra-bar-area">
              <div className="ra-bar" style={{ height: `${(week.count / chart.max) * 100}%` }} />
            </div>
            <span className="ra-bar-label">{weekLabel(week.weekStart)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default RecruiterAnalytics;