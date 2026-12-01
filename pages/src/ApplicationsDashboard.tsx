import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
// Same look as the profile pages: sidebar, cards and buttons come from ProfileManagement.css.
// @ts-ignore CSS is loaded by the bundler; TypeScript has no CSS module declaration.
import './ProfileManagement.css';
// @ts-ignore CSS is loaded by the bundler; TypeScript has no CSS module declaration.
import './ApplicationsDashboard.css';
// @ts-ignore CSS is loaded by the bundler; TypeScript has no CSS module declaration.
import './InterviewPanels.css';
import StatusBadge from './StatusBadge';
import ApplicationActivity from './ApplicationActivity';
import StatusSummary from './StatusSummary';
import StatsCards from './StatsCards';
import NotesPanel from './NotesPanel';
import StatusTimeline from './StatusTimeline';
import InterviewCard from './InterviewCard';
import { isUpcoming } from './utils/interviewFormat';
import { APPLICATION_STATUSES, Application, Interview, StatusFilter } from './applicationStatus';

// Only what the sidebar badge needs from GET /api/profile.
interface SidebarProfile {
  fullName: string;
  headline: string;
  role: string;
}

const EMPTY_SIDEBAR_PROFILE: SidebarProfile = { fullName: '', headline: '', role: '' };

// "Oct 18, 2026" (falls back to the raw text if the date can't be read).
function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value || '—';
  }
  return date.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });
}

const ApplicationsDashboard: React.FC = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<SidebarProfile>(EMPTY_SIDEBAR_PROFILE);
  const [applications, setApplications] = useState<Application[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [openNotesId, setOpenNotesId] = useState<string | null>(null);
  const [openTimelineId, setOpenTimelineId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [withdrawError, setWithdrawError] = useState('');

  // Load the logged-in job seeker's applications once, when the page opens.
  useEffect(() => {
    async function loadDashboard() {
      try {
        const [profileResponse, applicationsResponse] = await Promise.all([
          fetch('/api/profile', { credentials: 'same-origin' }),
          fetch('/api/applications/me', { credentials: 'same-origin' }),
        ]);

        // Not logged in (or session expired) -> back to the login page.
        if (profileResponse.status === 401 || applicationsResponse.status === 401) {
          navigate('/login');
          return;
        }

        const profileResult = await profileResponse.json();

        // A recruiter landed here -> send them to their own profile page.
        if (profileResponse.ok && profileResult.profile.role === 'employer') {
          navigate('/recruiter/profile');
          return;
        }

        const applicationsResult = await applicationsResponse.json();

        if (!applicationsResponse.ok) {
          setLoadError(applicationsResult.message || 'Could not load your applications.');
          return;
        }

        if (profileResponse.ok) {
          setProfile({ ...EMPTY_SIDEBAR_PROFILE, ...profileResult.profile });
        }
        setApplications(applicationsResult.applications);
      } catch {
        setLoadError('Could not reach the server. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }

    loadDashboard();
  }, [navigate]);

  // How many applications have each status (always counted over the full list).
  const counts = useMemo(() => {
    const result = { All: applications.length } as Record<StatusFilter, number>;
    APPLICATION_STATUSES.forEach(status => {
      result[status] = applications.filter(application => application.status === status).length;
    });
    return result;
  }, [applications]);

  const visibleApplications = useMemo(
    () =>
      statusFilter === 'All'
        ? applications
        : applications.filter(application => application.status === statusFilter),
    [applications, statusFilter]
  );

  // Interviews that are still ahead for active applications (soonest first).
  const upcomingInterviews = useMemo(
    () =>
      applications
        .filter(application => application.status === 'Interview' && application.interview && isUpcoming(application.interview))
        .sort((a, b) =>
          new Date(a.interview!.scheduledAt).getTime() - new Date(b.interview!.scheduledAt).getTime()),
    [applications]
  );

  // The server saved the answer: show it right away.
  const handleInterviewAnswered = (applicationId: string, interview: Interview) => {
    setApplications(current =>
      current.map(application => (application.id === applicationId ? { ...application, interview } : application))
    );
  };

  // Keep the list in sync after a note is saved or deleted.
  const handleNotesSaved = (applicationId: string, notes: string) => {
    setApplications(prev =>
      prev.map(application =>
        application.id === applicationId ? { ...application, notes } : application
      )
    );
  };

  async function handleWithdraw(applicationId: string) {
    if (!window.confirm('Withdraw this application? You can apply again if the job is still open.')) {
      return;
    }
    setWithdrawingId(applicationId);
    setWithdrawError('');
    try {
      const response = await fetch(`/api/applications/${encodeURIComponent(applicationId)}/withdraw`, {
        method: 'PATCH', credentials: 'same-origin',
      });
      if (response.status === 401) {
        navigate('/login');
        return;
      }
      const result = await response.json();
      if (!response.ok) {
        setWithdrawError(result.message || 'Could not withdraw your application.');
        return;
      }
      setApplications(current => current.map(application =>
        application.id === applicationId ? { ...application, status: 'Withdrawn' } : application
      ));
    } catch {
      setWithdrawError('Could not reach the server. Please try again.');
    } finally {
      setWithdrawingId(null);
    }
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    navigate('/login');
  };

  // Initials for the avatar, safe even if the name is short or empty.
  const initials =
    profile.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('') || '?';

  if (isLoading) {
    return <div style={{ padding: '2rem' }}>Loading your applications...</div>;
  }

  if (loadError) {
    return <div style={{ padding: '2rem', color: '#b00020' }}>{loadError}</div>;
  }

  return (
    <div className="softqa-split-container">
      {/* Left Navigation / Sidebar Panel */}
      <aside className="softqa-sidebar">
        <div className="brand-header">
          <div className="brand-icon">{`{...}`}</div>
          <span className="brand-name">CareerConnect</span>
        </div>

        <div className="sidebar-content">
          <div className="user-badge">
            <div className="user-avatar">
              {initials}
            </div>
            <div className="user-details">
              <h3>{profile.fullName}</h3>
              <p>{profile.headline}</p>
            </div>
          </div>

          <nav className="sidebar-nav">
            <Link to="/profile" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Profile Info</span>
            </Link>
            <Link to="/jobs" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>Find Jobs</span>
            </Link>
            <Link to="/recommended" className="nav-item">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.05 2.93a1 1 0 011.9 0l1.7 4.14 4.46.36a1 1 0 01.57 1.75l-3.4 2.9 1.04 4.35a1 1 0 01-1.5 1.09L12 14.9l-3.82 2.62a1 1 0 01-1.5-1.09l1.04-4.35-3.4-2.9a1 1 0 01.57-1.75l4.46-.36 1.7-4.14z" />
              </svg>
              <span>Recommended Jobs</span>
            </Link>
            <Link to="/applications" className="nav-item active">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <span>My Applications</span>
            </Link>
          </nav>
        </div>

        <div className="sidebar-footer">
          <button type="button" className="btn-secondary" onClick={handleLogout} style={{ marginBottom: '0.75rem', width: '100%' }}>
            Log out
          </button>
          <p>© 2026 CareerConnect</p>
        </div>
      </aside>

      {/* Right Main Content Pane */}
      <main className="softqa-main-content">
        <div className="content-container">
          <header className="main-header">
            <h1>Application History</h1>
            <p>Track every job you have applied to and see where each application stands.</p>
          </header>

          <div className="profile-form">
            <StatsCards refreshKey={applications.map(application => application.status).join(',')} />

            {/* US-32: interview invitations that are still ahead, with Accept / Decline */}
            {upcomingInterviews.length > 0 && (
              <section className="card-section" id="interviews">
                <div className="card-header">
                  <h2>Upcoming Interviews</h2>
                  <p>Answer each invitation and add it to your calendar.</p>
                </div>
                {upcomingInterviews.map(application => (
                  <div className="iv-upcoming-item" key={application.id}>
                    <p className="iv-upcoming-title">{application.jobTitle}{application.company ? ` · ${application.company}` : ''}</p>
                    <InterviewCard application={application} onAnswered={handleInterviewAnswered} />
                  </div>
                ))}
              </section>
            )}

            {/* Card 1: Status counts (also the status filter) */}
            <section className="card-section">
              <div className="card-header">
                <h2>Status Overview</h2>
                <p>Select a status to filter your applications.</p>
              </div>

              <StatusSummary
                counts={counts}
                activeFilter={statusFilter}
                onSelect={setStatusFilter}
              />
            </section>

            <ApplicationActivity applications={applications} />

            {/* Card 2: The applications list */}
            <section className="card-section">
              <div className="card-header">
                <h2>{statusFilter === 'All' ? 'All Applications' : `${statusFilter} Applications`}</h2>
                <p>
                  Showing {visibleApplications.length} of {applications.length}{' '}
                  {applications.length === 1 ? 'application' : 'applications'}.
                </p>
              </div>

              {withdrawError && <p role="alert">{withdrawError}</p>}
              {applications.length === 0 ? (
                <div className="applications-empty">
                  <p>You have not applied to any jobs yet.</p>
                  <Link to="/jobs" className="btn-primary applications-empty-link">Find jobs</Link>
                </div>
              ) : visibleApplications.length === 0 ? (
                <div className="applications-empty">
                  <p>No applications with the status “{statusFilter}”.</p>
                  <button type="button" className="btn-secondary" onClick={() => setStatusFilter('All')}>
                    Show all applications
                  </button>
                </div>
              ) : (
                <div className="applications-table-wrap">
                  <table className="applications-table">
                    <thead>
                      <tr>
                        <th scope="col">Job Title</th>
                        <th scope="col">Company</th>
                        <th scope="col">Date Applied</th>
                        <th scope="col">Status</th>
                        <th scope="col">Notes</th>
                        <th scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleApplications.map(application => (
                        <React.Fragment key={application.id}>
                          <tr>
                            <td className="job-title-cell">
                              {application.jobTitle}
                              {application.resumeLabel && (
                                <span className="muted-cell" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 400 }}>
                                  Resume: {application.resumeLabel}
                                </span>
                              )}
                            </td>
                            <td className="muted-cell">{application.company || '—'}</td>
                            <td className="muted-cell">{formatDate(application.appliedAt)}</td>
                            <td>
                              <StatusBadge status={application.status} />
                              <button
                                type="button"
                                className="timeline-toggle"
                                aria-expanded={openTimelineId === application.id}
                                onClick={() =>
                                  setOpenTimelineId(openTimelineId === application.id ? null : application.id)
                                }
                              >
                                {openTimelineId === application.id
                                  ? 'Hide timeline'
                                  : `Timeline (${(application.history || []).length || 1})`}
                              </button>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn-secondary"
                                onClick={() =>
                                  setOpenNotesId(openNotesId === application.id ? null : application.id)
                                }
                              >
                                {application.notes ? 'View notes' : 'Add note'}
                              </button>
                            </td>
                            <td>
                              {application.status === 'Applied' && (
                                <button type="button" className="btn-secondary"
                                  disabled={withdrawingId !== null}
                                  onClick={() => handleWithdraw(application.id)}>
                                  {withdrawingId === application.id ? 'Withdrawing...' : 'Withdraw'}
                                </button>
                              )}
                            </td>
                          </tr>
                          {openTimelineId === application.id && (
                            <tr>
                              <td colSpan={6}>
                                <StatusTimeline
                                  history={
                                    application.history && application.history.length > 0
                                      ? application.history
                                      : [{ status: 'Applied', changedAt: application.appliedAt }]
                                  }
                                />
                              </td>
                            </tr>
                          )}
                          {openNotesId === application.id && (
                            <tr>
                              <td colSpan={6}>
                                <NotesPanel
                                  applicationId={application.id}
                                  initialNotes={application.notes || ''}
                                  onSaved={notes => handleNotesSaved(application.id, notes)}
                                />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ApplicationsDashboard;