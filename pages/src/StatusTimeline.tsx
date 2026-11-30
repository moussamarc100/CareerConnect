import React from 'react';
import { sortHistory } from './utils/statusRules';
import { statusSlug } from './applicationStatus';

interface HistoryEntry {
  status: string;
  changedAt: string; // ISO date
}

interface StatusTimelineProps {
  history: HistoryEntry[];
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' });
}

// US#06-SP4: every status an application went through, oldest first, with its date and time.
const StatusTimeline: React.FC<StatusTimelineProps> = ({ history }) => {
  const entries = sortHistory(history);

  if (entries.length === 0) {
    return <p className="muted-cell">No status changes yet.</p>;
  }

  return (
    <ol className="status-timeline" aria-label="Status timeline">
      {entries.map((entry, index) => (
        <li
          key={`${entry.changedAt}-${index}`}
          className={index === entries.length - 1 ? 'current' : ''}
        >
          <span className={`status-timeline-dot status-${statusSlug(entry.status)}`} />
          <strong>{entry.status}</strong>
          <span className="muted-cell">{formatDateTime(entry.changedAt)}</span>
        </li>
      ))}
    </ol>
  );
};

export default StatusTimeline;
