import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface Stats {
  total: number;
  applied: number;
  underReview: number;
  interviews: number;
  offers: number;
  rejections: number;
  responseRate: number;
}

// Summary numbers of the logged-in job seeker (GET /api/applications/me/stats).
// refreshKey changes when the applications change, so the numbers reload.
function StatsCards({ refreshKey = '' }: { refreshKey?: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/applications/me/stats', { credentials: 'same-origin' });
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || 'Could not load your stats.');
          return;
        }
        setError('');
        setStats(data.stats);
      } catch {
        setError('Could not reach the server.');
      }
    };
    load();
  }, [refreshKey]);

  if (error) {
    return <p className="stats-error">{error}</p>;
  }

  if (!stats) {
    return null;
  }

  return (
    <section className="stats-row" aria-label="Job search summary">
      <div className="stat-card">
        <span className="stat-value">{stats.total}</span>
        <span className="stat-label">Applications</span>
      </div>
      <div className="stat-card">
        <span className="stat-value">{stats.interviews}</span>
        <span className="stat-label">Interviews</span>
      </div>
      <div className="stat-card">
        <span className="stat-value">{stats.offers}</span>
        <span className="stat-label">Offers</span>
      </div>
      <div className="stat-card">
        <span className="stat-value">{stats.rejections}</span>
        <span className="stat-label">Rejections</span>
      </div>
      <div className="stat-card">
        <span className="stat-value">{stats.responseRate}%</span>
        <span className="stat-label">Response rate</span>
        <span className="stat-hint">Moved past Applied</span>
      </div>

      {stats.total === 0 && (
        <div className="stats-start">
          <span>You have not applied to any job yet.</span>
          <Link to="/jobs" className="btn-primary applications-empty-link">
            Start applying
          </Link>
        </div>
      )}
    </section>
  );
}

export default StatsCards;