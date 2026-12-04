const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withWorld, getData } = require('./testHelper');

// What the numbers should be, recomputed straight from the stored data.
function expectedFor(recruiterId) {
  const data = getData();
  const jobIds = data.jobs.filter((job) => job.recruiterId === recruiterId).map((job) => job.id);
  const mine = data.applications.filter(
    (application) => jobIds.includes(application.jobId) && application.status !== 'Withdrawn'
  );
  const count = (status) => mine.filter((application) => application.status === status).length;
  return {
    postings: jobIds.length,
    total: mine.length,
    applied: count('Applied'),
    underReview: count('Under Review'),
    interviews: count('Interview'),
    offers: count('Offered'),
    rejections: count('Rejected'),
  };
}

test('AT-4: the pipeline sums the applications of all my postings', () =>
  withWorld(async ({ world, request }) => {
    const res = await request('/api/jobs/mine/stats', { as: world.recruiterA.id });
    assert.equal(res.status, 200);
    const body = await res.json();
    const expected = expectedFor(world.recruiterA.id);

    const { stats } = body;
    assert.equal(stats.postings, expected.postings);
    assert.equal(stats.totalApplications, expected.total);
    assert.equal(stats.pipeline.Applied, expected.applied);
    assert.equal(stats.pipeline['Under Review'], expected.underReview);
    assert.equal(stats.pipeline.Interview, expected.interviews);
    assert.equal(stats.pipeline.Offered, expected.offers);
    assert.equal(stats.pipeline.Rejected, expected.rejections);
    assert.equal(
      Object.values(stats.pipeline).reduce((sum, value) => sum + value, 0),
      stats.totalApplications,
      'the statuses add up to the total'
    );
    assert.equal(stats.weekly.length, stats.weeks, 'one entry per week');
  }));

test('AT-3: a status change shows up in the pipeline on the next load', () =>
  withWorld(async ({ world, request }) => {
    const change = await request(`/api/applications/${world.applicationA1.id}/status`, {
      as: world.recruiterA.id,
      method: 'PATCH',
      body: { status: 'Interview' },
    });
    assert.equal(change.status, 200);

    const { stats } = await (await request('/api/jobs/mine/stats', { as: world.recruiterA.id })).json();
    const expected = expectedFor(world.recruiterA.id);
    assert.equal(stats.pipeline.Interview, expected.interviews);
    assert.ok(stats.pipeline.Interview >= 1);
    assert.equal(stats.pipeline.Applied, expected.applied);
  }));

test('AT-7: a recruiter never sees the applications of another recruiter', () =>
  withWorld(async ({ world, request }) => {
    const a = await (await request('/api/jobs/mine/stats', { as: world.recruiterA.id })).json();
    const b = await (await request('/api/jobs/mine/stats', { as: world.recruiterB.id })).json();

    const expectedA = expectedFor(world.recruiterA.id).total;
    const expectedB = expectedFor(world.recruiterB.id).total;

    assert.equal(a.stats.totalApplications, expectedA);
    assert.equal(b.stats.totalApplications, expectedB);
    assert.notEqual(a.stats.totalApplications, expectedA + expectedB, 'B has applications that A does not get');
  }));

test('AT-7: job seekers get 403 and logged-out users get 401, with no data', () =>
  withWorld(async ({ world, request }) => {
    const seeker = await request('/api/jobs/mine/stats', { as: world.seekerA.id });
    assert.equal(seeker.status, 403);
    assert.doesNotMatch(await seeker.text(), /pipeline/);

    assert.equal((await request('/api/jobs/mine/stats')).status, 401);
  }));
  