import React from 'react';
import { APPLICATION_STATUSES, STATUS_DESCRIPTIONS, ApplicationStatus, statusSlug } from './applicationStatus';

interface StatusBadgeProps {
  status: string;
}

// Small colored pill showing an application's current status.
const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const isKnown = (APPLICATION_STATUSES as readonly string[]).includes(status);
  const modifier = isKnown ? statusSlug(status) : 'unknown';
  const description = isKnown ? STATUS_DESCRIPTIONS[status as ApplicationStatus] : undefined;

  return (
    <span className={`status-badge status-${modifier}`} title={description}>
      {status || 'Unknown'}
    </span>
  );
};

export default StatusBadge;
