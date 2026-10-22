import React from 'react';
import { APPLICATION_STATUSES } from './applicationStatus';

interface StatusBadgeProps {
  status: string;
}

// Small colored pill showing an application's current status.
const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const isKnown = (APPLICATION_STATUSES as readonly string[]).includes(status);
  const modifier = isKnown ? status.toLowerCase() : 'unknown';

  return <span className={`status-badge status-${modifier}`}>{status || 'Unknown'}</span>;
};

export default StatusBadge;
