import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatInterviewDate, localInputToIso, isoToLocalInput, responseLabel, isUpcoming, interviewSummary, meetingLink,
} from '../src/utils/interviewFormat.js';
import { scheduleInterview, answerInterview, calendarUrl } from '../src/utils/interviewActions.js';
import { notificationPath } from '../src/utils/notificationActions.js';
import { checkResumeFile } from '../src/utils/resumeFile.js';

test('US-32: dates are shown in a fixed time zone and bad dates show a dash', () => {
  assert.match(formatInterviewDate('2026-11-20T19:00:00.000Z', 'UTC'), /Nov 20, 2026/);
  assert.match(formatInterviewDate('2026-11-20T19:00:00.000Z', 'UTC'), /7:00/);
  assert.equal(formatInterviewDate('nope'), '—');
  assert.equal(formatInterviewDate(''), '—');
});

test('US-32: datetime-local values convert to an exact moment and back', () => {
  const iso = localInputToIso('2026-11-20T14:30');
  assert.equal(new Date(iso).getHours(), 14);
  assert.equal(isoToLocalInput(iso), '2026-11-20T14:30');
  assert.equal(localInputToIso(''), '');
  assert.equal(localInputToIso('garbage'), '');
  assert.equal(isoToLocalInput('garbage'), '');
});

test('US-32: answer labels, upcoming check, summary and meeting links', () => {
  assert.equal(responseLabel({ response: 'accepted' }), 'Accepted');
  assert.equal(responseLabel({ response: 'declined' }), 'Declined');
  assert.equal(responseLabel({ response: 'pending' }), 'Awaiting answer');
  assert.equal(responseLabel(null), 'Awaiting answer');

  const now = new Date('2026-11-20T12:00:00Z');
  assert.equal(isUpcoming({ scheduledAt: '2026-11-21T12:00:00Z' }, now), true);
  assert.equal(isUpcoming({ scheduledAt: '2026-11-19T12:00:00Z' }, now), false);
  assert.equal(isUpcoming(null, now), false);

  assert.match(interviewSummary({ scheduledAt: '2026-11-20T19:00:00Z', response: 'accepted' }, 'UTC'), /· Accepted$/);
  assert.equal(interviewSummary(null), '');

  assert.equal(meetingLink('https://meet.example.com/a'), 'https://meet.example.com/a');
  assert.equal(meetingLink('Room H-537'), '');
  assert.equal(meetingLink('javascript:alert(1)'), '');
  assert.equal(meetingLink('https://x.com/a b'), '');
});

test('US-32: notifications open the right page', () => {
  assert.equal(notificationPath({ type: 'interview', interviewAt: '2026-11-20T19:00:00Z' }), '/applications');
  // The plain status-change notification (no interview time) still does not navigate.
  assert.equal(notificationPath({ type: 'interview', jobId: 'job1' }), null);
  assert.equal(notificationPath({ type: 'interview-reminder' }), '/applications');
  assert.equal(
    notificationPath({ type: 'interview-response', jobId: 'job1', applicationId: 'a/1' }),
    '/recruiter/jobs/job1/applicants/a%2F1');
  assert.equal(notificationPath({ type: 'interview-response', jobId: 'job1' }), null);
});

test('US-32: scheduling and answering send authenticated PATCH requests and report errors', async () => {
  const calls = [];
  const ok = (body) => async (url, options) => { calls.push({ url, options }); return { ok: true, json: async () => body }; };

  const scheduled = await scheduleInterview('app 1', { location: 'Zoom' }, ok({ message: 'Interview scheduled.' }));
  assert.equal(scheduled.message, 'Interview scheduled.');
  assert.equal(calls[0].url, '/api/applications/app%201/interview');
  assert.equal(calls[0].options.method, 'PATCH');
  assert.equal(calls[0].options.credentials, 'same-origin');
  assert.deepEqual(JSON.parse(calls[0].options.body), { location: 'Zoom' });

  await answerInterview('app1', 'accepted', ok({ interview: {} }));
  assert.equal(calls[1].url, '/api/applications/app1/interview/response');
  assert.deepEqual(JSON.parse(calls[1].options.body), { response: 'accepted' });

  await assert.rejects(scheduleInterview('a', {}, async () => ({ ok: false, json: async () => ({ message: 'The interview must be in the future.' }) })), /in the future/);
  await assert.rejects(answerInterview('a', 'declined', async () => ({ ok: false, json: async () => { throw new Error('bad json'); } })), /try again/);
  assert.equal(calendarUrl('app1'), '/api/applications/app1/interview.ics');
});

test('US-33: resume files are checked before upload', () => {
  assert.equal(checkResumeFile({ name: 'cv.PDF', size: 100 }), '');
  assert.equal(checkResumeFile({ name: 'cv.docx', size: 100 }), '');
  assert.match(checkResumeFile({ name: 'virus.exe', size: 100 }), /PDF, DOC or DOCX/);
  assert.match(checkResumeFile({ name: 'cv.pdf', size: 5 * 1024 * 1024 + 1 }), /5MB/);
});
