// Tests for routes/savedJobs.js (US-09 saved jobs).
// Uses the shared test world from testHelper.js: in-memory data, a real
// Express app and two seekers so ownership can be checked.

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { withWorld, getData } = require('./testHelper');

test('US-09: a job seeker can save a job, sees it newest first, and cannot save it twice', () => withWorld(async ({ world, request }) => {
  const first = await request(`/api/saved-jobs/${world.jobA.id}`, { as: world.seekerA.id, method: 'POST' });
  assert.equal(first.status, 201);

  // Save a second job a little later so the order is testable.
  await new Promise((resolve) => setTimeout(resolve, 5));
  const second = await request(`/api/saved-jobs/${world.jobB.id}`, { as: world.seekerA.id, method: 'POST' });
  assert.equal(second.status, 201);

  const again = await request(`/api/saved-jobs/${world.jobA.id}`, { as: world.seekerA.id, method: 'POST' });
  assert.equal(again.status, 200, 'saving the same job again is harmless');
  assert.equal((await again.json()).message, 'Job already saved.');

  const list = await request('/api/saved-jobs', { as: world.seekerA.id });
  assert.equal(list.status, 200);
  const { savedJobs } = await list.json();

  assert.deepEqual(savedJobs.map((saved) => saved.jobId), [world.jobB.id, world.jobA.id], 'newest first');
  assert.equal(savedJobs[1].title, world.jobA.title, 'job details are joined in');
  assert.equal(savedJobs[1].applied, true, 'seekerA already applied to jobA in the test world');
  assert.equal(savedJobs[0].applied, false);
  assert.equal(getData().savedJobs.length, 2, 'no duplicate row was written');
}));

test('US-09: saving an unknown job gives 404 and writes nothing', () => withWorld(async ({ world, request }) => {
  const response = await request('/api/saved-jobs/does-not-exist', { as: world.seekerA.id, method: 'POST' });
  assert.equal(response.status, 404);
  assert.equal(getData().savedJobs.length, 0);
}));

test('US-09: unsaving removes only that job for that seeker', () => withWorld(async ({ world, request }) => {
  await request(`/api/saved-jobs/${world.jobA.id}`, { as: world.seekerA.id, method: 'POST' });
  await request(`/api/saved-jobs/${world.jobA.id}`, { as: world.seekerB.id, method: 'POST' });

  const removed = await request(`/api/saved-jobs/${world.jobA.id}`, { as: world.seekerA.id, method: 'DELETE' });
  assert.equal(removed.status, 200);

  const notSaved = await request(`/api/saved-jobs/${world.jobA.id}`, { as: world.seekerA.id, method: 'DELETE' });
  assert.equal(notSaved.status, 404, 'removing it twice says it is not saved');

  const remaining = getData().savedJobs;
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].userId, world.seekerB.id, "seekerB's saved job is untouched");
}));

test('US-09: a job that was deleted still shows in the list with a clear label', () => withWorld(async ({ world, request }) => {
  await request(`/api/saved-jobs/${world.jobA.id}`, { as: world.seekerA.id, method: 'POST' });

  // Simulate the posting disappearing from jobs.json.
  const data = getData();
  data.jobs = data.jobs.filter((job) => job.id !== world.jobA.id);

  const list = await request('/api/saved-jobs', { as: world.seekerA.id });
  const { savedJobs } = await list.json();
  assert.equal(savedJobs[0].title, 'Job no longer available');
  assert.equal(savedJobs[0].status, 'closed');
}));

test('US-09: recruiters and logged-out users cannot use saved jobs', () => withWorld(async ({ world, request }) => {
  const asRecruiter = await request('/api/saved-jobs', { as: world.recruiterA.id });
  assert.equal(asRecruiter.status, 403);

  const recruiterSave = await request(`/api/saved-jobs/${world.jobA.id}`, { as: world.recruiterA.id, method: 'POST' });
  assert.equal(recruiterSave.status, 403);

  const loggedOut = await request('/api/saved-jobs');
  assert.equal(loggedOut.status, 401);

  assert.equal(getData().savedJobs.length, 0);
}));
