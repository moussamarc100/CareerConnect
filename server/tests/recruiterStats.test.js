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

    assert.equal(body.postings, expected.postings);
    for (const key of ['total', 'applied', 'underReview', 'interviews', 'offers', 'rejections']) {
      assert.equal(body.stats[key], expected[key], key);
    }
    const { stats } = body;
    assert.equal(
      stats.applied + stats.underReview + stats.interviews + stats.offers + stats.rejections,
      stats.total,
      'the statuses add up to the total'
    );
    assert.equal(body.appliedDates.length, stats.total, 'one date per application');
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
    assert.equal(stats.interviews, expected.interviews);
    assert.ok(stats.interviews >= 1);
    assert.equal(stats.applied, expected.applied);
  }));

test('AT-7: a recruiter never sees the applications of another recruiter', () =>
  withWorld(async ({ world, request }) => {
    const a = await (await request('/api/jobs/mine/stats', { as: world.recruiterA.id })).json();
    const b = await (await request('/api/jobs/mine/stats', { as: world.recruiterB.id })).json();

    assert.equal(a.stats.total, expectedFor(world.recruiterA.id).total);
    assert.equal(b.stats.total, expectedFor(world.recruiterB.id).total);
    assert.equal(a.stats.total + b.stats.total, expectedFor(world.recruiterA.id).total + expectedFor(world.recruiterB.id).total);
    assert.notEqual(a.stats.total, a.stats.total + b.stats.total, 'B has applications that A does not get');
  }));

test('AT-7: job seekers get 403 and logged-out users get 401, with no data', () =>
  withWorld(async ({ world, request }) => {
    const seeker = await request('/api/jobs/mine/stats', { as: world.seekerA.id });
    assert.equal(seeker.status, 403);
    assert.doesNotMatch(await seeker.text(), /appliedDates/);

    assert.equal((await request('/api/jobs/mine/stats')).status, 401);
  }));
  