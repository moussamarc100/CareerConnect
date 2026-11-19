// Build only known internal routes, rather than following a URL stored in data.
export function notificationPath(notification) {
  if (notification.type === 'new-application' && notification.jobId) {
    return `/recruiter/jobs/${encodeURIComponent(notification.jobId)}/applicants`;
  }
  // US-32: the recruiter opens the candidate who answered; the job seeker opens My Applications.
  if (notification.type === 'interview-response' && notification.jobId && notification.applicationId) {
    return `/recruiter/jobs/${encodeURIComponent(notification.jobId)}/applicants/${encodeURIComponent(notification.applicationId)}`;
  }
  // An invitation created by scheduling carries the interview time and opens My Applications,
  // where the job seeker can answer it. The plain "moved to Interview" status notification
  // (no interview time) stays in the bell and does not navigate.
  if ((notification.type === 'interview' && notification.interviewAt) || notification.type === 'interview-reminder') {
    return '/applications';
  }
  return null;
}

// Wait for the server before changing the unread badge or opening a page.
export async function markNotificationRead(id, request = fetch) {
  const response = await request(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH', credentials: 'same-origin',
  });
  if (!response.ok) throw new Error('Could not mark notification as read. Please try again.');
  return response.json();
}

// US-29: delete one notification. The server soft-deletes it, so reminders are not re-created.
export async function deleteNotification(id, request = fetch) {
  const response = await request(`/api/notifications/${encodeURIComponent(id)}`, {
    method: 'DELETE', credentials: 'same-origin',
  });
  if (!response.ok) throw new Error('Could not delete notification. Please try again.');
  return response.json();
}

// US-29: "Clear read" deletes every read notification of the logged-in user.
export async function clearReadNotifications(request = fetch) {
  const response = await request('/api/notifications/read', {
    method: 'DELETE', credentials: 'same-origin',
  });
  if (!response.ok) throw new Error('Could not clear read notifications. Please try again.');
  return response.json();
}
