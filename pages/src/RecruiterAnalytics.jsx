import { useEffect, useState } from "react";
import { pipelineSegments, weeklyBars, hasAnyData, formatWeekLabel } from "./utils/recruiterAnalytics";
import "./RecruiterAnalytics.css";

// Hiring analytics for the recruiter dashboard (US#09-SP4): pipeline by status + applications per week.
function RecruiterAnalytics({ refreshKey = 0 }) {
  const [weeks, setWeeks] = useState(12);
  // The last answer from the server, tagged with the range it was asked for.
  const [result, setResult] = useState(null);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/jobs/mine/stats?weeks=${weeks}`, { credentials: "same-origin" })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (ok && data.stats) setResult({ weeks, stats: data.stats, error: "" });
        else setResult({ weeks, stats: null, error: data.message || "Could not load your hiring analytics." });
      })
      .catch(() => {
        if (!cancelled) setResult({ weeks, stats: null, error: "Could not reach the server." });
      });

    return () => {
      cancelled = true;
    };
  }, [weeks, refreshKey]);

  const loading = !result || result.weeks !== weeks;
  const stats = result ? result.stats : null;
  const error = result && !loading ? result.error : "";

  const segments = stats ? pipelineSegments(stats.pipeline) : [];
  const bars = stats ? weeklyBars(stats.weekly) : [];

  return (
    <section className="ra-card" aria-label="Hiring analytics">
      <div className="ra-head">
        <h2 className="ra-title">Hiring analytics</h2>
        <label className="ra-range">
          <span>Time range</span>
          <select value={weeks} onChange={(event) => setWeeks(Number(event.target.value))}>
            <option value={4}>Last 4 weeks</option>
            <option value={12}>Last 12 weeks</option>
          </select>
        </label>
      </div>

      {error && <p className="ra-error">{error}</p>}
      {loading && !stats && <p className="ra-muted">Loading analytics…</p>}

      {stats && !error && !hasAnyData(stats) && (
        <p className="ra-muted">No applications yet. Your pipeline and weekly chart will appear here once candidates apply.</p>
      )}

      {stats && !error && hasAnyData(stats) && (
        <>
          <div className="ra-totals">
            <div><strong>{stats.postings}</strong><span>Postings ({stats.openPostings} open)</span></div>
            <div><strong>{stats.totalApplications}</strong><span>Active applicants</span></div>
            <div><strong>{stats.shortlisted}</strong><span>Shortlisted</span></div>
          </div>

          <h3 className="ra-sub">Pipeline</h3>
          <div className="ra-pipeline">
            {segments.map((item) => (
              <div className="ra-stage" key={item.status}>
                <span className="ra-stage-count">{item.count}</span>
                <span className="ra-stage-name">{item.status}</span>
                <span className="ra-stage-bar"><span style={{ width: `${item.percent}%` }} /></span>
              </div>
            ))}
          </div>

          <h3 className="ra-sub">Applications received per week</h3>
          <div className="ra-chart" role="img" aria-label={`Applications received in each of the last ${stats.weeks} weeks`}>
            {bars.map((week) => (
              <div className="ra-col" key={week.weekStart} title={`Week of ${week.weekStart}: ${week.count}`}>
                <span className="ra-col-count">{week.count}</span>
                <span className="ra-col-bar" style={{ height: `${week.height}%` }} />
                <span className="ra-col-label">{formatWeekLabel(week.weekStart)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default RecruiterAnalytics;
