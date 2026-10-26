// The statuses an application can have (see README: Applied, Interview, Offered, Rejected).
export const APPLICATION_STATUSES = ['Applied', 'Interview', 'Offered', 'Rejected', 'Withdrawn'] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

// "All" is only used by the dashboard filter, never stored on an application.
export type StatusFilter = 'All' | ApplicationStatus;

// Mirrors one item of GET /api/applications/me (application joined with its job).
export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  appliedAt: string; // ISO date
  status: ApplicationStatus;
  notes?: string; // private note, only returned to the job seeker who owns the application
}