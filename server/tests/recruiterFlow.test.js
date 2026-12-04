// US#06-SP4 + US#07-SP4: the whole recruiter -> job seeker journey through the real routes.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const { withWorld, getData } = require('./testHelper');

test('E2E: recruiter posts a job, a seeker finds and applies, status updates reach the seeker, archiving keeps history', () =>
  withWorld(async ({ world, request }) => {
    const { recruiterA, seekerA } = world;
    getData().profiles.push({
      userId: seekerA.id,
      resumes: [{ id: 'cv1', label: 'Main', fileId: 'resume-appA1', fileName: 'cv.pdf', isPrimary: true }],
      resumeId: 'resume-appA1',
      resumeName: 'cv.pdf',
    });
    getData().applications = []; // start clean for this seeker

    // 1. Recruiter posts a job with a future deadline.
    const created = await request('/api/jobs', {
      as: recruiterA.id,
      method: 'POST',
      body: {
        title: 'Platform Engineer', company: 'Company A', location: 'Montreal', type: 'Full-time',
        salaryRange: { min: 60000, max: 90000 }, description: 'Node and React.', deadline: '2099-06-30',
      },
    });
    assert.equal(created.status, 201);
    const job = (await created.json()).job;

    // 2. The seeker finds it in search (by company name) and sees its details.
    const search = await (await request('/api/jobs?keyword=Company%20A', { as: seekerA.id })).json();
    assert.ok(search.jobs.some((item) => item.id === job.id));
    assert.equal((await request(`/api/jobs/${job.id}`, { as: seekerA.id })).status, 200);

    // 3. The seeker applies; the recruiter is notified; a duplicate application is refused.
    const applied = await request('/api/applications', { as: seekerA.id, method: 'POST', body: { jobId: job.id } });
    assert.equal(applied.status, 201);
    const application = (await applied.json()).application;
    assert.equal((await request('/api/applications', { as: seekerA.id, method: 'POST', body: { jobId: job.id } })).status, 409);
    const recruiterBell = await (await request('/api/notifications', { as: recruiterA.id })).json();
    assert.ok(recruiterBell.notifications.some((item) => item.type === 'new-application'));

    // 4. Recruiter moves the application forward; the seeker is notified and sees the timeline.
    for (const status of ['Under Review', 'Interview']) {
      const moved = await request(`/api/applications/${application.id}/status`, { as: recruiterA.id, method: 'PATCH', body: { status } });
      assert.equal(moved.status, 200, status);
    }
    const back = await request(`/api/applications/${application.id}/status`, { as: recruiterA.id, method: 'PATCH', body: { status: 'Applied' } });
    assert.equal(back.status, 400, 'a status cannot move backwards');

    const mine = await (await request('/api/applications/me', { as: seekerA.id })).json();
    const mineApp = mine.applications.find((item) => item.id === application.id);
    assert.equal(mineApp.status, 'Interview');
    assert.deepEqual(mineApp.history.map((entry) => entry.status), ['Applied', 'Under Review', 'Interview']);

    const seekerBell = await (await request('/api/notifications', { as: seekerA.id })).json();
    assert.ok(seekerBell.notifications.some((item) => item.type === 'status'));

    // 5. Analytics see the applicant in the Interview stage.
    const stats = await (await request('/api/jobs/mine/stats', { as: recruiterA.id })).json();
    assert.equal(stats.stats.pipeline.Interview, 1);

    // 6. Archiving the job removes it from search but the seeker keeps the application.
    assert.equal((await request(`/api/jobs/${job.id}/archive`, { as: recruiterA.id, method: 'PATCH' })).status, 200);
    const after = await (await request('/api/jobs?keyword=Platform', { as: seekerA.id })).json();
    assert.equal(after.jobs.some((item) => item.id === job.id), false);
    const kept = await (await request('/api/applications/me', { as: seekerA.id })).json();
    assert.ok(kept.applications.some((item) => item.id === application.id));

    // 7. The seeker cannot apply to the archived job again with a new account state.
    assert.equal((await request('/api/applications', { as: world.seekerB.id, method: 'POST', body: { jobId: job.id } })).status >= 400, true);
  }));
