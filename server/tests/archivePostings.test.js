// US-20: one test per acceptance test (AT-20.1 to AT-20.4).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withWorld, getData, makeUser, makeApplication } = require('./testHelper');

const jobStatus = (id) => getData().jobs.find((job) => job.id === id).status;

async function searchIds(request, as) {
  const res = await request('/api/jobs', { as });
  assert.equal(res.status, 200);
  return (await res.json()).jobs.map((job) => job.id);
}

test('AT-20.1: archiving an open posting removes it from job search', async () => {
  await withWorld(async ({ world, request }) => {
    assert.ok((await searchIds(request, 'seekerA')).includes('jobA'));

    const res = await request('/api/jobs/jobA/archive', { as: 'recruiterA', method: 'PATCH' });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).job.status, 'archived');
    assert.equal(jobStatus('jobA'), 'archived');

    assert.ok(!(await searchIds(request, 'seekerA')).includes('jobA'));
    assert.ok((await searchIds(request, 'seekerA')).includes(world.jobB.id));

    // Nobody can apply to an archived posting.
    const apply = await request('/api/applications', {
      as: 'seekerB',
      method: 'POST',
      body: { jobId: 'jobA' },
    });
    assert.equal(apply.status, 409);
  });
});

test('AT-20.2: an archived posting keeps its applications for the recruiter', async () => {
  await withWorld(async ({ world, request }) => {
    const extra = makeUser({ id: 'seekerC' });
    getData().users.push(extra);
    getData().applications.push(makeApplication(extra, world.jobA, { id: 'appC1' }));

    await request('/api/jobs/jobA/archive', { as: 'recruiterA', method: 'PATCH' });

    const mine = await (await request('/api/jobs/mine', { as: 'recruiterA' })).json();
    const archived = mine.jobs.find((job) => job.id === 'jobA');
    assert.equal(archived.status, 'archived');
    assert.equal(archived.applicationCount, 3);

    const res = await request('/api/jobs/jobA/applications', { as: 'recruiterA' });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).applications.length, 3);
  });
});

test('AT-20.3: reopening an archived posting puts it back in job search', async () => {
  await withWorld(async ({ request }) => {
    await request('/api/jobs/jobA/archive', { as: 'recruiterA', method: 'PATCH' });

    const res = await request('/api/jobs/jobA/reopen', { as: 'recruiterA', method: 'PATCH' });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).job.status, 'open');
    assert.ok((await searchIds(request, 'seekerA')).includes('jobA'));

    // Reopening an already open posting is refused (409) instead of silently succeeding.
    const again = await request('/api/jobs/jobA/reopen', { as: 'recruiterA', method: 'PATCH' });
    assert.equal(again.status, 409);

    // A closed posting can be reopened too.
    await request('/api/jobs/jobA/close', { as: 'recruiterA', method: 'PATCH' });
    const fromClosed = await request('/api/jobs/jobA/reopen', { as: 'recruiterA', method: 'PATCH' });
    assert.equal(fromClosed.status, 200);
    assert.equal(jobStatus('jobA'), 'open');
  });
});

test('AT-20.4: a recruiter cannot archive or reopen another recruiter\'s posting', async () => {
  await withWorld(async ({ request }) => {
    const archive = await request('/api/jobs/jobB/archive', { as: 'recruiterA', method: 'PATCH' });
    assert.equal(archive.status, 403);
    assert.equal(jobStatus('jobB'), 'open');

    await request('/api/jobs/jobB/archive', { as: 'recruiterB', method: 'PATCH' });
    const reopen = await request('/api/jobs/jobB/reopen', { as: 'recruiterA', method: 'PATCH' });
    assert.equal(reopen.status, 403);
    assert.equal(jobStatus('jobB'), 'archived');

    // Job seekers cannot archive at all.
    const seeker = await request('/api/jobs/jobA/archive', { as: 'seekerA', method: 'PATCH' });
    assert.equal(seeker.status, 403);
    assert.equal(jobStatus('jobA'), 'open');
  });
});
