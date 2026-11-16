// US-21: application counts on each of the recruiter's postings.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withWorld, getData, makeApplication } = require('./testHelper');

// ---------- US-21: application counts ----------

async function myJob(request, id) {
  const res = await request('/api/jobs/mine', { as: 'recruiterA' });
  assert.equal(res.status, 200);
  return (await res.json()).jobs.find((job) => job.id === id);
}

test('AT-21.1: withdrawn applications are not counted', async () => {
  await withWorld(async ({ world, request }) => {
    const apps = getData().applications;
    apps.push(makeApplication(world.seekerA, world.jobA, { id: 'appX', status: 'Interview' }));
    apps.push(makeApplication(world.seekerB, world.jobA, { id: 'appW', status: 'Withdrawn' }));

    // jobA: appA1, appB1, appX + one withdrawn -> 3
    assert.equal((await myJob(request, 'jobA')).applicationCount, 3);
  });
});

test('AT-21.2: the card shows how many applications are still awaiting review', async () => {
  await withWorld(async ({ world, request }) => {
    getData().applications.push(
      makeApplication(world.seekerA, world.jobA, { id: 'appI', status: 'Interview' })
    );
    const job = await myJob(request, 'jobA');
    assert.equal(job.applicationCount, 3);
    assert.equal(job.appliedCount, 2);
  });
});

test('AT-21.3: a posting with no applications shows 0', async () => {
  await withWorld(async ({ world, request }) => {
    getData().jobs.push({ ...world.jobA, id: 'jobEmpty' });
    const job = await myJob(request, 'jobEmpty');
    assert.equal(job.applicationCount, 0);
    assert.equal(job.appliedCount, 0);
  });
});

test('AT-21.4: changing a status updates the awaiting-review count', async () => {
  await withWorld(async ({ request }) => {
    assert.equal((await myJob(request, 'jobA')).appliedCount, 2);

    const res = await request('/api/applications/appA1/status', {
      as: 'recruiterA',
      method: 'PATCH',
      body: { status: 'Under Review' },
    });
    assert.equal(res.status, 200);

    const job = await myJob(request, 'jobA');
    assert.equal(job.appliedCount, 1);
    assert.equal(job.applicationCount, 2);
  });
});

test('US-21: counts only include the recruiter\'s own postings', async () => {
  await withWorld(async ({ request }) => {
    const res = await request('/api/jobs/mine', { as: 'recruiterA' });
    const ids = (await res.json()).jobs.map((job) => job.id);
    assert.deepEqual(ids, ['jobA']);
  });
});
