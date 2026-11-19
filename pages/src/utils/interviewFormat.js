// Small pure helpers for interview dates and labels (US-32). No React, no network.

// "Fri, Nov 20, 2026, 2:00 p.m." in the user's own time zone (tests pass a fixed one).
export function formatInterviewDate(value, timeZone) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-CA', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', ...(timeZone ? { timeZone } : {}),
  }).format(date);
}

// <input type="datetime-local"> gives "2026-11-20T14:00" (the user's local time).
// The server wants an exact moment, so convert it ("" if it cannot be read).
export function localInputToIso(value) {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

// The reverse: an ISO moment as the local "2026-11-20T14:00" a datetime-local input expects.
export function isoToLocalInput(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const RESPONSE_LABELS = {
  pending: 'Awaiting answer',
  accepted: 'Accepted',
  declined: 'Declined',
};

export function responseLabel(interview) {
  return RESPONSE_LABELS[(interview && interview.response) || 'pending'] || RESPONSE_LABELS.pending;
}

// True while the interview is still ahead of us.
export function isUpcoming(interview, now = new Date()) {
  if (!interview) {
    return false;
  }
  const startsAt = new Date(interview.scheduledAt).getTime();
  return !Number.isNaN(startsAt) && startsAt > now.getTime();
}

// Short line for the applicants table: "Fri, Nov 20, 2:00 p.m. · Accepted".
export function interviewSummary(interview, timeZone) {
  if (!interview) {
    return '';
  }
  return `${formatInterviewDate(interview.scheduledAt, timeZone)} · ${responseLabel(interview)}`;
}

// A meeting link becomes clickable; plain places ("Room H-537") stay text. Only http(s) is allowed.
export function meetingLink(location) {
  const text = String(location || '').trim();
  return /^https?:\/\/\S+$/i.test(text) ? text : '';
}
