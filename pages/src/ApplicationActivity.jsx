import { useState } from 'react';
import { groupByWeek } from './utils/groupByWeek';

export default function ApplicationActivity({ applications }) {
  const [range, setRange] = useState(4);
  // Use the full list from /api/applications/me, not the status-filtered list.
  const weeks = groupByWeek(applications, range);
  const largestCount = Math.max(1, ...weeks.map(week => week.count));
  const total = weeks.reduce((sum, week) => sum + week.count, 0);

  return (
    <section className="card-section" aria-labelledby="activity-heading">
      <div className="card-header">
        <h2 id="activity-heading">Applications over time</h2>
        <p>Weekly submissions, including withdrawn applications. Weeks start Monday (UTC).</p>
      </div>
      <label className="activity-range">
        Show
        <select value={range} onChange={event => setRange(Number(event.target.value))}>
          <option value={4}>Last 4 weeks</option>
          <option value={12}>Last 12 weeks</option>
        </select>
      </label>
      {applications.length === 0 ? (
        <p className="applications-empty">No applications yet. Your weekly activity will appear here after you apply.</p>
      ) : (
        <>
          <p>{total} {total === 1 ? 'application' : 'applications'} submitted in this period.</p>
          {total === 0 && <p>No applications submitted during these weeks.</p>}
          <div className="activity-chart-scroll">
            <ol className="activity-chart" aria-label="Applications per week">
              {weeks.map(week => {
                const label = new Date(`${week.weekStart}T00:00:00Z`).toLocaleDateString('en-CA', {
                  month: 'short', day: 'numeric', timeZone: 'UTC',
                });
                return (
                  <li className="activity-week" key={week.weekStart}
                    aria-label={`Week of ${week.weekStart}: ${week.count} applications`}>
                    <span className="activity-count">{week.count}</span>
                    {/* All bars share one scale; zero stays at the baseline. */}
                    <div className="activity-track" aria-hidden="true">
                      <div className="activity-bar" style={{ height: `${(week.count / largestCount) * 100}%` }} />
                    </div>
                    <span className="activity-date">{label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </>
      )}
    </section>
  );
}
