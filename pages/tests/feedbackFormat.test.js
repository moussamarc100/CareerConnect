import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFeedbackRequest, formatSavedDate, describeFeedback } from '../src/utils/feedbackFormat.js';

test('without a resume or a job, no body is sent (the old behaviour)', () => {
  assert.deepEqual(buildFeedbackRequest(undefined, undefined), {});
  assert.deepEqual(buildFeedbackRequest('', ''), {});
});

test('the resume id and the job id are sent only when they are chosen', () => {
  const both = buildFeedbackRequest('resume-1', 'job-1');
  assert.equal(both.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(both.body), { resumeId: 'resume-1', jobId: 'job-1' });

  assert.deepEqual(JSON.parse(buildFeedbackRequest('resume-1', '').body), { resumeId: 'resume-1' });
  assert.deepEqual(JSON.parse(buildFeedbackRequest(undefined, 'job-1').body), { jobId: 'job-1' });
});

test('the saved date is readable, and a bad date gives an empty text', () => {
  assert.equal(formatSavedDate('2026-11-30T12:00:00.000Z'), 'Nov 30, 2026');
  assert.equal(formatSavedDate('not a date'), '');
  assert.equal(formatSavedDate(undefined), '');
});

test('the saved feedback shows its date, resume label and job title', () => {
  const text = describeFeedback({
    generatedAt: '2026-11-30T12:00:00.000Z',
    resumeLabel: 'Main CV',
    jobTitle: 'Junior Web Developer',
  });
  assert.equal(text, 'Saved on Nov 30, 2026 · Resume: Main CV · For job: Junior Web Developer');
});

test('feedback without a job is shown as general feedback', () => {
  const text = describeFeedback({ generatedAt: '2026-11-30T12:00:00.000Z', resumeLabel: 'Main CV', jobTitle: '' });
  assert.equal(text, 'Saved on Nov 30, 2026 · Resume: Main CV · General feedback');
  assert.equal(describeFeedback({}), 'General feedback');
});