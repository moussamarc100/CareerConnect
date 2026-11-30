// The statuses an application can have, in the order a job seeker sees them move.
// "Withdrawn" is set by the job seeker; the others (except "Applied") are set by the recruiter.
export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Interview',
  'Offered',
  'Rejected',
  'Withdrawn',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

// Short explanation of each status (shown as a tooltip on the badge).
export const STATUS_DESCRIPTIONS: Record<ApplicationStatus, string> = {
  Applied: 'Your application was sent. The recruiter has not looked at it yet.',
  'Under Review': 'The recruiter is reviewing your application.',
  Interview: 'You were selected for an interview.',
  Offered: 'The company made you an offer.',
  Rejected: 'The company decided not to move forward.',
  Withdrawn: 'You withdrew this application.',
};

// "Under Review" -> "under-review" (safe to use in a CSS class name).
export function statusSlug(status: string): string {
  return status.toLowerCase().replace(/\s+/g, '-');
}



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
  resumeLabel?: string; // name of the resume that was sent with this application (US-33)
  interview?: Interview | null; // set when a recruiter scheduled an interview (US-32)
  history?: { status: string; changedAt: string }[]; // every status change, oldest first (US#06-SP4)
}

// Mirrors the "interview" object the server sends.
export interface Interview {
  scheduledAt: string; // ISO date
  durationMinutes: number;
  location: string;
  message: string;
  response: 'pending' | 'accepted' | 'declined';
  respondedAt: string | null;
}