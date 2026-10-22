import React from 'react';
import { APPLICATION_STATUSES, StatusFilter } from './applicationStatus';

interface StatusSummaryProps {
  counts: Record<StatusFilter, number>;
  activeFilter: StatusFilter;
  onSelect: (filter: StatusFilter) => void;
}

const FILTERS: StatusFilter[] = ['All', ...APPLICATION_STATUSES];

// One clickable card per status showing how many applications have it.
// Clicking a card filters the list; clicking the active card again goes back to "All".
const StatusSummary: React.FC<StatusSummaryProps> = ({ counts, activeFilter, onSelect }) => {
  return (
    <div className="status-summary" role="group" aria-label="Filter applications by status">
      {FILTERS.map(filter => {
        const isActive = filter === activeFilter;

        return (
          <button
            key={filter}
            type="button"
            className={`status-card${isActive ? ' active' : ''}`}
            aria-pressed={isActive}
            onClick={() => onSelect(isActive ? 'All' : filter)}
          >
            <span className="status-card-count">{counts[filter]}</span>
            <span className="status-card-label">{filter}</span>
          </button>
        );
      })}
    </div>
  );
};

export default StatusSummary;
