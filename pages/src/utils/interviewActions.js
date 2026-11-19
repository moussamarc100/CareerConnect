// Requests for interview invitations (US-32). The request function is a parameter so tests
// can use a fake instead of the network (same pattern as notificationActions.js).

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

// Recruiter: schedule or reschedule. `details` = { scheduledAt (ISO), durationMinutes, location, message }.
export async function scheduleInterview(applicationId, details, request = fetch) {
  const response = await request(`/api/applications/${encodeURIComponent(applicationId)}/interview`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(details),
  });
  const result = await readJson(response);
  if (!response.ok) {
    throw new Error(result.message || 'Could not schedule the interview. Please try again.');
  }
  return result;
}

// Job seeker: answer "accepted" or "declined".
export async function answerInterview(applicationId, answer, request = fetch) {
  const response = await request(`/api/applications/${encodeURIComponent(applicationId)}/interview/response`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ response: answer }),
  });
  const result = await readJson(response);
  if (!response.ok) {
    throw new Error(result.message || 'Could not save your answer. Please try again.');
  }
  return result;
}

export function calendarUrl(applicationId) {
  return `/api/applications/${encodeURIComponent(applicationId)}/interview.ics`;
}
