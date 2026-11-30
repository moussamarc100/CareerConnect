// US#06-SP4: one test per acceptance test (AT1 to AT8) for applying and tracking applications.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withWorld, getData, makeJob } = require('./testHelper');

// Gives a job seeker a resume on file, which applying needs.
function giveResume(userId) {
  getData().profiles.push({ userId, resumeId: `resume-${userId}.pdf`, resumeName: 'cv.pdf' });
}

const apply = (request, as, jobId) =>
  request('/api/applications', { as, method: 'POST', body: { jobId } });

const setStatus = (request, id, status, as = 'recruiterA') =>
  request(`/api/applications/${id}/status`, { as, method: 'PATCH', body: { status } });

async function myApplications(request, as) {
  const res = await request('/api/applications/me', { as });
  assert.equal(res.status, 200);
  return (await res.json()).applications;
}

test('AT1: applying with a resume on file gives a confirmation and shows as "Applied"', async () => {
  await withWorld(async ({ world, request }) => {
    const job = makeJob(world.recruiterA, { id: 'jobNew' });
    getData().jobs.push(job);
    giveResume('seekerA');

    const res = await apply(request, 'seekerA', 'jobNew');
    assert.equal(res.status, 201);
    assert.ok((await res.json()).message);

    const mine = await myApplications(request, 'seekerA');
    const created = mine.find((item) => item.jobId === 'jobNew');
    assert.equal(created.status, 'Applied');
    assert.deepEqual(created.history.map((entry) => entry.status), ['Applied']);
  });
});

test('AT2: a second application to the same job returns 409 and creates no duplicate', async () => {
  await withWorld(async ({ request }) => {
    giveResume('seekerA');
    // seekerA already applied to jobA in the shared test world.
    const before = getData().applications.length;

    const res = await apply(request, 'seekerA', 'jobA');
    assert.equal(res.status, 409);
    assert.equal(getData().applications.length, before);
  });
});

test('AT3: applying after the deadline or to a closed/archived job is refused with a clear message', async () => {
  await withWorld(async ({ world, request }) => {
    giveResume('seekerA');
    getData().jobs.push(
      makeJob(world.recruiterA, { id: 'jobLate', deadline: '2000-01-01' }),
      makeJob(world.recruiterA, { id: 'jobClosed', status: 'closed' }),
      makeJob(world.recruiterA, { id: 'jobArchived', status: 'archived' })
    );
    const before = getData().applications.length;

    const late = await apply(request, 'seekerA', 'jobLate');
    assert.equal(late.status, 400);
    assert.match((await late.json()).message, /deadline/i);

    for (const id of ['jobClosed', 'jobArchived']) {
      const res = await apply(request, 'seekerA', id);
      assert.equal(res.status, 409);
      assert.match((await res.json()).message, /closed/i);
    }
    assert.equal(getData().applications.length, before);
  });
});

test('AT4: the timeline shows Applied -> Under Review -> Interview with timestamps', async () => {
  await withWorld(async ({ request }) => {
    assert.equal((await setStatus(request, 'appA1', 'Under Review')).status, 200);
    assert.equal((await setStatus(request, 'appA1', 'Interview')).status, 200);

    const app = (await myApplications(request, 'seekerA')).find((item) => item.id === 'appA1');
    assert.deepEqual(app.history.map((entry) => entry.status), ['Applied', 'Under Review', 'Interview']);
    app.history.forEach((entry) => assert.ok(!Number.isNaN(Date.parse(entry.changedAt))));
  });
});

test('AT5: unknown, backwards or withdrawn changes are refused and nothing changes', async () => {
  await withWorld(async ({ request }) => {
    const statusOf = (id) => getData().applications.find((item) => item.id === id).status;

    // Unknown status value -> 400.
    assert.equal((await setStatus(request, 'appA1', 'Hired')).status, 400);
    assert.equal(statusOf('appA1'), 'Applied');

    // Backwards change -> 409.
    await setStatus(request, 'appA1', 'Interview');
    assert.equal((await setStatus(request, 'appA1', 'Under Review')).status, 409);
    assert.equal(statusOf('appA1'), 'Interview');

    // Nothing changes after "Rejected".
    await setStatus(request, 'appA1', 'Rejected');
    assert.equal((await setStatus(request, 'appA1', 'Offered')).status, 409);
    assert.equal(statusOf('appA1'), 'Rejected');

    // A withdrawn application cannot be changed -> 409.
    await request('/api/applications/appB1/withdraw', { as: 'seekerB', method: 'PATCH' });
    assert.equal((await setStatus(request, 'appB1', 'Under Review')).status, 409);
    assert.equal(statusOf('appB1'), 'Withdrawn');
  });
});

test('AT6: an application stays in the job seeker\'s history after the job is archived', async () => {
  await withWorld(async ({ request }) => {
    const archive = await request('/api/jobs/jobA/archive', { as: 'recruiterA', method: 'PATCH' });
    assert.equal(archive.status, 200);

    const app = (await myApplications(request, 'seekerA')).find((item) => item.id === 'appA1');
    assert.ok(app);
    assert.equal(app.jobTitle, 'Job jobA');
    assert.equal(app.status, 'Applied');
  });
});

test('AT7: filtering by status keeps only matching applications and the counts match', async () => {
  await withWorld(async ({ world, request }) => {
    giveResume('seekerB');
    getData().jobs.push(makeJob(world.recruiterA, { id: 'jobC' }));
    assert.equal((await apply(request, 'seekerB', 'jobC')).status, 201);
    // seekerB now has appB1 (jobA), appB2 (jobB) and the new jobC application.
    await setStatus(request, 'appB1', 'Interview');

    const mine = await myApplications(request, 'seekerB');
    const byStatus = (status) => mine.filter((item) => item.status === status);

    assert.equal(mine.length, 3);
    assert.equal(byStatus('Interview').length, 1);
    assert.equal(byStatus('Applied').length, 2);
    assert.equal(byStatus('Interview').length + byStatus('Applied').length, mine.length);

    const stats = (await (await request('/api/applications/me/stats', { as: 'seekerB' })).json()).stats;
    assert.equal(stats.total, 3);
    assert.equal(stats.interviews, 1);
  });
});

test('AT8: a withdrawn application is no longer counted by the recruiter and can be re-applied', async () => {
  await withWorld(async ({ request }) => {
    giveResume('seekerA');
    const count = async () => {
      const mine = await (await request('/api/jobs/mine', { as: 'recruiterA' })).json();
      return mine.jobs.find((job) => job.id === 'jobA').applicationCount;
    };
    assert.equal(await count(), 2);

    const withdraw = await request('/api/applications/appA1/withdraw', { as: 'seekerA', method: 'PATCH' });
    assert.equal(withdraw.status, 200);
    assert.equal(await count(), 1);

    assert.equal((await apply(request, 'seekerA', 'jobA')).status, 201);
    assert.equal(await count(), 2);
  });
});
