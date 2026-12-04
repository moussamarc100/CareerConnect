const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const database = require('../utils/database');
let data;
let failNotifications = false;
// Fake data only: the team's saved JSON files are never touched.
database.readData = (name) => structuredClone(data[name] || []);
database.writeData = (name, value) => {
  if (name === 'notifications' && failNotifications) throw new Error('Test storage failure');
  data[name] = structuredClone(value);
};

const interviewRoutes = require('../routes/interviews');
const applicationRoutes = require('../routes/applications');
const jobRoutes = require('../routes/jobs');
const notificationRoutes = require('../routes/notifications');
const { checkInterviewReminders } = require('../utils/notifications');
const { validateInterviewInput, publicInterview } = require('../utils/interview');
const { buildInterviewIcs, escapeText, foldLine, toIcsDate } = require('../utils/interviewCalendar');

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days) => new Date(Date.now() + days * DAY).toISOString();
const validBody = (extra = {}) => ({ scheduledAt: inDays(3), location: 'https://meet.example.com/abc', message: 'Bring a laptop.', ...extra });

function resetData() {
  failNotifications = false;
  data = {
    users: [
      { id: 'seeker', role: 'employee', fullName: 'Sam Seeker' },
      { id: 'seekerB', role: 'employee', fullName: 'Blake Other' },
      { id: 'owner', role: 'employer', fullName: 'Olive Owner' },
      { id: 'other', role: 'employer', fullName: 'Otto Other' },
    ],
    profiles: [],
    jobs: [
      { id: 'job1', recruiterId: 'owner', title: 'Web Developer', company: 'Acme', status: 'open', deadline: '2099-12-31' },
    ],
    applications: [
      { id: 'app1', userId: 'seeker', jobId: 'job1', status: 'Applied', appliedAt: inDays(-3), history: [{ status: 'Applied', changedAt: inDays(-3) }] },
      { id: 'app2', userId: 'seekerB', jobId: 'job1', status: 'Applied', appliedAt: inDays(-2) },
    ],
    notifications: [],
    savedJobs: [],
  };
}

async function withServer(run) {
  resetData();
  const app = express();
  app.use(express.json());
  // This header only exists in this isolated test server.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/applications', interviewRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/notifications', notificationRoutes);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (url, user, method = 'GET', body) => fetch(base + url, {
    method,
    headers: { ...(user ? { 'test-user': user } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  try {
    await run(call);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const notificationsFor = (userId) => data.notifications.filter((item) => item.userId === userId);

test('AT-32.1: scheduling sets the status to Interview, adds history and sends exactly one interview notification', () => withServer(async (call) => {
  const res = await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody());
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.application.status, 'Interview');
  assert.equal(body.application.interview.response, 'pending');
  assert.deepEqual(body.application.history.map((entry) => entry.status), ['Applied', 'Interview']);
  assert.equal(data.applications[0].status, 'Interview');

  const mine = notificationsFor('seeker');
  assert.equal(mine.length, 1);
  assert.equal(mine[0].type, 'interview');
  assert.match(mine[0].message, /Web Developer/);
  assert.match(mine[0].message, /Acme/);
  assert.equal(mine[0].interviewAt, body.application.interview.scheduledAt);
  assert.equal(mine[0].applicationId, 'app1');
  // Nobody else is notified.
  assert.equal(notificationsFor('owner').length, 0);
  assert.equal(notificationsFor('seekerB').length, 0);
}));

test('AT-32.1: the seeker and the recruiter both see the interview in their application lists', () => withServer(async (call) => {
  await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody({ durationMinutes: 45 }));
  const mine = await (await call('/api/applications/me', 'seeker')).json();
  const own = mine.applications.find((item) => item.id === 'app1');
  assert.equal(own.interview.location, 'https://meet.example.com/abc');
  assert.equal(own.interview.durationMinutes, 45);
  assert.equal(own.interview.scheduledBy, undefined);

  const list = await (await call('/api/jobs/job1/applications', 'owner')).json();
  assert.equal(list.applications.find((item) => item.id === 'app1').interview.response, 'pending');
  assert.equal(list.applications.find((item) => item.id === 'app2').interview, null);
}));

test('AT-32.2 and AT-32.3: accepting or declining is saved and the recruiter is notified', () => withServer(async (call) => {
  await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody());

  const accepted = await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'accepted' });
  assert.equal(accepted.status, 200);
  assert.equal(data.applications[0].interview.response, 'accepted');
  assert.ok(data.applications[0].interview.respondedAt);
  let recruiterNotes = notificationsFor('owner');
  assert.equal(recruiterNotes.length, 1);
  assert.equal(recruiterNotes[0].type, 'interview-response');
  assert.match(recruiterNotes[0].message, /Sam Seeker accepted the interview for "Web Developer"/);
  assert.equal(recruiterNotes[0].jobId, 'job1');
  assert.equal(recruiterNotes[0].applicationId, 'app1');

  const declined = await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'declined' });
  assert.equal(declined.status, 200);
  assert.equal(data.applications[0].interview.response, 'declined');
  recruiterNotes = notificationsFor('owner');
  assert.equal(recruiterNotes.length, 2);
  assert.match(recruiterNotes[1].message, /declined/);

  // Answering the same way again succeeds without a new notification.
  const again = await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'declined' });
  assert.equal(again.status, 200);
  assert.equal(notificationsFor('owner').length, 2);
}));

test('AT-32.4: a missing, invalid or past date, a missing location or bad values are refused and nothing changes', () => withServer(async (call) => {
  const before = JSON.stringify(data);
  const bad = [
    {},
    validBody({ scheduledAt: undefined }),
    validBody({ scheduledAt: 'not a date' }),
    validBody({ scheduledAt: inDays(-1) }),
    validBody({ location: '   ' }),
    validBody({ location: 'x'.repeat(201) }),
    validBody({ message: 'x'.repeat(501) }),
    validBody({ durationMinutes: 5 }),
    validBody({ durationMinutes: 'abc' }),
  ];
  for (const body of bad) {
    const res = await call('/api/applications/app1/interview', 'owner', 'PATCH', body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  assert.equal(JSON.stringify(data), before);
}));

test("AT-32.5: another recruiter's posting gives 403 and nothing changes", () => withServer(async (call) => {
  const before = JSON.stringify(data);
  assert.equal((await call('/api/applications/app1/interview', 'other', 'PATCH', validBody())).status, 403);
  assert.equal((await call('/api/applications/app1/interview', 'seeker', 'PATCH', validBody())).status, 403);
  assert.equal((await call('/api/applications/missing/interview', 'owner', 'PATCH', validBody())).status, 404);
  assert.equal((await call('/api/applications/app1/interview', null, 'PATCH', validBody())).status, 401);
  assert.equal(JSON.stringify(data), before);
}));

test("AT-32.6: a seeker cannot answer or download another seeker's interview", () => withServer(async (call) => {
  await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody());
  const before = JSON.stringify(data.applications);

  assert.equal((await call('/api/applications/app1/interview/response', 'seekerB', 'PATCH', { response: 'accepted' })).status, 404);
  assert.equal((await call('/api/applications/app1/interview.ics', 'seekerB')).status, 404);
  assert.equal((await call('/api/applications/app1/interview/response', 'owner', 'PATCH', { response: 'accepted' })).status, 403);
  assert.equal((await call('/api/applications/app1/interview/response', null, 'PATCH', { response: 'accepted' })).status, 401);
  assert.equal(JSON.stringify(data.applications), before);
}));

test('AT-32.7: withdrawn and already decided applications cannot get an interview', () => withServer(async (call) => {
  data.applications[0].status = 'Withdrawn';
  data.applications[1].status = 'Rejected';
  const before = JSON.stringify(data);
  assert.equal((await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody())).status, 409);
  assert.equal((await call('/api/applications/app2/interview', 'owner', 'PATCH', validBody())).status, 409);
  data.applications[1].status = 'Offered';
  assert.equal((await call('/api/applications/app2/interview', 'owner', 'PATCH', validBody())).status, 409);
  assert.equal(JSON.stringify(data.notifications), JSON.stringify(JSON.parse(before).notifications));
}));

test('AT-32.8: an interview within 24 hours gets exactly one reminder, even when checked twice', () => withServer(async (call) => {
  const startsAt = new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString();
  await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody({ scheduledAt: startsAt }));

  // Fetching notifications runs the check each time.
  await call('/api/notifications', 'seeker');
  await call('/api/notifications', 'seeker');
  assert.equal(checkInterviewReminders(), 0);
  const reminders = notificationsFor('seeker').filter((item) => item.type === 'interview-reminder');
  assert.equal(reminders.length, 1);
  assert.equal(reminders[0].interviewAt, startsAt);
  assert.match(reminders[0].message, /Web Developer/);

  // The recruiter gets no reminder.
  assert.equal(notificationsFor('owner').filter((item) => item.type === 'interview-reminder').length, 0);
}));

test('reminders: only for interviews that are close, not declined, still active, and rescheduling creates a new one', () => withServer(async (_call) => {
  const now = new Date('2026-11-20T12:00:00.000Z');
  const make = (id, hoursAhead, extra = {}) => ({
    id, userId: 'seeker', jobId: 'job1', status: 'Interview',
    interview: { scheduledAt: new Date(now.getTime() + hoursAhead * 3600 * 1000).toISOString(), response: 'pending', location: 'x' },
    ...extra,
  });
  data.applications = [
    make('soon', 5), make('far', 30), make('past', -2), make('declined', 5, {}),
    make('rejected', 5, { status: 'Rejected' }), make('noInterview', 5, { interview: undefined }),
  ];
  data.applications[3].interview.response = 'declined';

  assert.equal(checkInterviewReminders(now), 1);
  assert.deepEqual(data.notifications.map((item) => item.applicationId), ['soon']);
  assert.equal(checkInterviewReminders(now), 0);

  // The same application at a new time is a new reminder.
  data.applications[0].interview.scheduledAt = new Date(now.getTime() + 8 * 3600 * 1000).toISOString();
  assert.equal(checkInterviewReminders(now), 1);
  assert.equal(data.notifications.length, 2);
}));

test('AT-32.9: the calendar file has the right time, place and job title', () => withServer(async (call) => {
  const startsAt = '2099-05-04T18:30:00.000Z';
  await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody({ scheduledAt: startsAt, location: 'Room 4, Hall Bldg; floor 2', durationMinutes: 90 }));
  const res = await call('/api/applications/app1/interview.ics', 'seeker');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/calendar/);
  assert.match(res.headers.get('content-disposition'), /attachment; filename="interview\.ics"/);
  const text = await res.text();
  assert.match(text, /^BEGIN:VCALENDAR\r\n/);
  assert.match(text, /DTSTART:20990504T183000Z/);
  assert.match(text, /DTEND:20990504T200000Z/);
  assert.match(text, /SUMMARY:Interview: Web Developer at Acme/);
  assert.match(text, /LOCATION:Room 4\\, Hall Bldg\\; floor 2/);
  assert.match(text, /END:VEVENT\r\nEND:VCALENDAR\r\n$/);
  assert.equal((await call('/api/applications/app2/interview.ics', 'seekerB')).status, 404);
}));

test('AT-32.10: a notification failure does not cancel the interview', () => withServer(async (call) => {
  failNotifications = true;
  const originalError = console.error;
  console.error = () => {};
  try {
    const res = await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody());
    assert.equal(res.status, 200);
    assert.equal(data.applications[0].status, 'Interview');
    assert.ok(data.applications[0].interview);

    const answer = await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'accepted' });
    assert.equal(answer.status, 200);
    assert.equal(data.applications[0].interview.response, 'accepted');
  } finally {
    console.error = originalError;
  }
}));

test('rescheduling resets the answer, notifies again and removes the follow-up reminder', () => withServer(async (call) => {
  data.notifications.push({ id: 'f1', userId: 'seeker', type: 'follow-up', applicationId: 'app1', read: false, key: 'follow-up:app1', createdAt: inDays(-1) });
  await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody());
  assert.equal(notificationsFor('seeker').some((item) => item.type === 'follow-up'), false);
  await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'accepted' });

  const later = inDays(5);
  const res = await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody({ scheduledAt: later }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).message, 'Interview rescheduled.');
  assert.equal(data.applications[0].interview.response, 'pending');
  assert.equal(data.applications[0].interview.respondedAt, null);
  assert.equal(data.applications[0].history.length, 2);
  const mine = notificationsFor('seeker').filter((item) => item.type === 'interview');
  assert.equal(mine.length, 2);
  assert.match(mine[1].message, /rescheduled/);
}));

test('answering is refused for a bad value, a past interview, or a changed status', () => withServer(async (call) => {
  await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody());
  assert.equal((await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'maybe' })).status, 400);
  assert.equal((await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', {})).status, 400);
  assert.equal((await call('/api/applications/app2/interview/response', 'seekerB', 'PATCH', { response: 'accepted' })).status, 404);

  data.applications[0].interview.scheduledAt = inDays(-1);
  assert.equal((await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'accepted' })).status, 409);

  data.applications[0].interview.scheduledAt = inDays(2);
  data.applications[0].status = 'Rejected';
  assert.equal((await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'accepted' })).status, 409);
  data.applications[0].status = 'Withdrawn';
  assert.equal((await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'accepted' })).status, 409);
}));

test('the generic status route still works and creates no interview', () => withServer(async (call) => {
  const res = await call('/api/applications/app1/status', 'owner', 'PATCH', { status: 'Interview' });
  assert.equal(res.status, 200);
  assert.equal(data.applications[0].interview, undefined);
  // The plain status change keeps its own notification (no interview time, so no details to answer).
  const notice = notificationsFor('seeker');
  assert.equal(notice.length, 1);
  assert.equal(notice[0].type, 'interview');
  assert.equal(notice[0].interviewAt, undefined);
}));

test('validateInterviewInput trims, normalizes the date and applies the default duration', () => {
  const now = new Date('2026-11-16T00:00:00.000Z');
  const ok = validateInterviewInput({ scheduledAt: '2026-11-20T14:00:00-05:00', location: '  Room 1 ', message: ' hi ' }, now);
  assert.deepEqual(ok.interview, { scheduledAt: '2026-11-20T19:00:00.000Z', durationMinutes: 60, location: 'Room 1', message: 'hi' });
  assert.ok(validateInterviewInput(null, now).error);
  assert.ok(validateInterviewInput({ scheduledAt: '2026-11-16T00:00:00.000Z', location: 'x' }, now).error);
  assert.equal(publicInterview(null), null);
  assert.equal(publicInterview({ scheduledAt: 'x', scheduledBy: 'owner' }).scheduledBy, undefined);
  assert.equal(publicInterview({ scheduledAt: 'x' }).response, 'pending');
});

test('calendar helpers escape text, fold long lines and format UTC dates', () => {
  assert.equal(toIcsDate('2026-11-20T19:00:00.123Z'), '20261120T190000Z');
  assert.equal(escapeText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const long = foldLine('DESCRIPTION:' + 'é'.repeat(100));
  for (const line of long.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75);
  assert.equal(long.split('\r\n').map((line, i) => (i ? line.slice(1) : line)).join(''), 'DESCRIPTION:' + 'é'.repeat(100));
  const ics = buildInterviewIcs(
    { id: 'a1', interview: { scheduledAt: '2026-11-20T19:00:00.000Z', location: 'Zoom', message: 'Line 1\nLine 2' } },
    { title: 'Dev', company: 'Acme' },
    new Date('2026-11-16T10:00:00.000Z'));
  assert.match(ics, /DTSTAMP:20261116T100000Z/);
  assert.match(ics, /DTEND:20261120T200000Z/);
  assert.match(ics, /DESCRIPTION:Line 1\\nLine 2\\nWhere: Zoom/);
});

test('US-32 with US-29: a deleted interview reminder is not created again, and invitations can be deleted', () => withServer(async (call) => {
  const startsAt = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
  await call('/api/applications/app1/interview', 'owner', 'PATCH', validBody({ scheduledAt: startsAt }));

  const first = await (await call('/api/notifications', 'seeker')).json();
  const reminder = first.notifications.find((item) => item.type === 'interview-reminder');
  const invitation = first.notifications.find((item) => item.type === 'interview');
  assert.ok(reminder && invitation);

  // The user deletes the reminder (soft delete) and the next check must not bring it back.
  assert.equal((await call(`/api/notifications/${reminder.id}`, 'seeker', 'DELETE')).status, 200);
  const second = await (await call('/api/notifications', 'seeker')).json();
  assert.equal(second.notifications.some((item) => item.type === 'interview-reminder'), false);
  assert.equal(data.notifications.filter((item) => item.type === 'interview-reminder').length, 1);

  // Invitations and the recruiter's answer notification can be deleted too.
  assert.equal((await call(`/api/notifications/${invitation.id}`, 'seeker', 'DELETE')).status, 200);
  await call('/api/applications/app1/interview/response', 'seeker', 'PATCH', { response: 'accepted' });
  const recruiterList = await (await call('/api/notifications', 'owner')).json();
  const answer = recruiterList.notifications.find((item) => item.type === 'interview-response');
  assert.ok(answer);
  assert.equal((await call(`/api/notifications/${answer.id}`, 'owner', 'DELETE')).status, 200);
  assert.equal((await call(`/api/notifications/${answer.id}`, 'seeker', 'DELETE')).status, 404);
}));
