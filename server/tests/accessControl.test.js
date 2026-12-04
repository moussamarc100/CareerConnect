const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withWorld, getData, snapshot } = require('./testHelper');

const validJob = {
  title: 'Edited title',
  company: 'Acme',
  location: 'Montreal',
  type: 'Full-time',
  salaryRange: { min: 50000, max: 70000 },
  description: 'Edited description.',
  deadline: '2099-12-31',
};

function recruiterEndpoints({ jobA, applicationA1 }) {
  return [
    { name: 'GET /api/jobs/mine', method: 'GET', path: '/api/jobs/mine', ownerOnly: false, ownerStatus: 200 },
    { name: 'POST /api/jobs', method: 'POST', path: '/api/jobs', body: validJob, ownerOnly: false, ownerStatus: 201 },
    { name: 'PUT /api/jobs/:id', method: 'PUT', path: `/api/jobs/${jobA.id}`, body: validJob, ownerOnly: true, ownerStatus: 200 },
    { name: 'PATCH /api/jobs/:id/close', method: 'PATCH', path: `/api/jobs/${jobA.id}/close`, ownerOnly: true, ownerStatus: 200 },
    { name: 'GET /api/jobs/:id/applications', method: 'GET', path: `/api/jobs/${jobA.id}/applications`, ownerOnly: true, ownerStatus: 200 },
    { name: 'PATCH /api/applications/:id/status', method: 'PATCH', path: `/api/applications/${applicationA1.id}/status`, body: { status: 'Interview' }, ownerOnly: true, ownerStatus: 200 },
    { name: 'GET /api/applications/:id/resume', method: 'GET', path: `/api/applications/${applicationA1.id}/resume`, ownerOnly: true, ownerStatus: 200 },
    { name: 'PATCH /api/applications/:id/shortlist', method: 'PATCH', path: `/api/applications/${applicationA1.id}/shortlist`, body: { shortlisted: true }, ownerOnly: true, ownerStatus: 200 },
    { name: 'PATCH /api/applications/:id/recruiter-notes', method: 'PATCH', path: `/api/applications/${applicationA1.id}/recruiter-notes`, body: { recruiterNotes: 'Private note' }, ownerOnly: true, ownerStatus: 200 },
  ];
}

test('AT-31.1: a job seeker gets 403 on every recruiter endpoint and nothing changes', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();

    for (const endpoint of recruiterEndpoints(world)) {
      for (const seeker of [world.seekerA, world.seekerB]) {
        const res = await request(endpoint.path, {
          as: seeker.id,
          method: endpoint.method,
          body: endpoint.body,
        });
        assert.equal(res.status, 403, `${endpoint.name} as ${seeker.id}`);
      }
    }

    assert.deepEqual(snapshot(), before);
  }));

test('AT-31.1: authorization is checked before the request body is validated', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();

    for (const endpoint of recruiterEndpoints(world).filter((item) => item.body)) {
      const res = await request(endpoint.path, {
        as: world.seekerA.id,
        method: endpoint.method,
        body: {},
      });
      assert.equal(res.status, 403, `${endpoint.name} with an empty body`);
    }

    assert.deepEqual(snapshot(), before);
  }));

test('AT-31.2: a logged-out user gets 401 on every recruiter endpoint and nothing changes', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();

    for (const endpoint of recruiterEndpoints(world)) {
      const res = await request(endpoint.path, {
        method: endpoint.method,
        body: endpoint.body,
      });
      assert.equal(res.status, 401, endpoint.name);
    }

    assert.deepEqual(snapshot(), before);
  }));

test('AT-31.2: a session of a deleted account is treated as not allowed', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();

    for (const endpoint of recruiterEndpoints(world)) {
      const res = await request(endpoint.path, {
        as: 'deleted-user',
        method: endpoint.method,
        body: endpoint.body,
      });
      assert.equal(res.status, 403, endpoint.name);
    }

    assert.deepEqual(snapshot(), before);
  }));

test('AT-31.3: recruiter B gets 403 on recruiter A\'s posting and nothing changes', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();

    for (const endpoint of recruiterEndpoints(world).filter((item) => item.ownerOnly)) {
      const res = await request(endpoint.path, {
        as: world.recruiterB.id,
        method: endpoint.method,
        body: endpoint.body,
      });
      assert.equal(res.status, 403, endpoint.name);
    }

    assert.deepEqual(snapshot(), before);
  }));

test('AT-31.3: recruiter A can use the same endpoints on their own posting', () =>
  withWorld(async ({ world, request }) => {
    for (const endpoint of recruiterEndpoints(world)) {
      const res = await request(endpoint.path, {
        as: world.recruiterA.id,
        method: endpoint.method,
        body: endpoint.body,
      });
      assert.equal(res.status, endpoint.ownerStatus, endpoint.name);
    }

    const job = getData().jobs.find((item) => item.id === world.jobA.id);
    assert.equal(job.status, 'closed');
    assert.equal(job.title, 'Edited title');
  }));

test('AT-31.3: a recruiter only lists their own postings and applicants', () =>
  withWorld(async ({ world, request }) => {
    const listB = await (await request('/api/jobs/mine', { as: world.recruiterB.id })).json();
    assert.deepEqual(listB.jobs.map((job) => job.id), [world.jobB.id]);

    const listA = await (await request('/api/jobs/mine', { as: world.recruiterA.id })).json();
    assert.deepEqual(listA.jobs.map((job) => job.id), [world.jobA.id]);

    const applicantsA = await (
      await request(`/api/jobs/${world.jobA.id}/applications`, { as: world.recruiterA.id })
    ).json();
    assert.deepEqual(
      applicantsA.applications.map((application) => application.id).sort(),
      [world.applicationA1.id, world.applicationB1.id].sort()
    );

    const applicantsB = await (
      await request(`/api/jobs/${world.jobB.id}/applications`, { as: world.recruiterB.id })
    ).json();
    assert.deepEqual(applicantsB.applications.map((application) => application.id), [world.applicationB2.id]);
  }));

test('AT-31.3: another recruiter cannot download an applicant resume', () =>
  withWorld(async ({ world, request }) => {
    const path = `/api/applications/${world.applicationA1.id}/resume`;

    const stolen = await request(path, { as: world.recruiterB.id });
    assert.equal(stolen.status, 403);
    assert.doesNotMatch(await stolen.text(), /resume of/);

    const allowed = await request(path, { as: world.recruiterA.id });
    assert.equal(allowed.status, 200);
    assert.match(await allowed.text(), /resume of seekerA/);
  }));

test('AT-31.4: a job seeker only sees their own applications', () =>
  withWorld(async ({ world, request }) => {
    const mineA = await (await request('/api/applications/me', { as: world.seekerA.id })).json();
    assert.deepEqual(mineA.applications.map((application) => application.id), [world.applicationA1.id]);

    const mineB = await (await request('/api/applications/me', { as: world.seekerB.id })).json();
    assert.deepEqual(
      mineB.applications.map((application) => application.id).sort(),
      [world.applicationB1.id, world.applicationB2.id].sort()
    );
  }));

test('AT-31.4: a job seeker never receives recruiter-only fields', () =>
  withWorld(async ({ world, request }) => {
    await request(`/api/applications/${world.applicationA1.id}/recruiter-notes`, {
      as: world.recruiterA.id,
      method: 'PATCH',
      body: { recruiterNotes: 'Private recruiter note' },
    });
    await request(`/api/applications/${world.applicationA1.id}/shortlist`, {
      as: world.recruiterA.id,
      method: 'PATCH',
      body: { shortlisted: true },
    });

    const res = await request('/api/applications/me', { as: world.seekerA.id });
    const text = await res.text();

    assert.doesNotMatch(text, /Private recruiter note/);
    assert.doesNotMatch(text, /recruiterNotes/);
    assert.doesNotMatch(text, /shortlisted/);
  }));

test('AT-31.4: a job seeker only reads and clears their own notifications', () =>
  withWorld(async ({ world, request }) => {
    const mineA = await (await request('/api/notifications', { as: world.seekerA.id })).json();
    assert.deepEqual(mineA.notifications.map((item) => item.id), [world.notificationA.id]);
    assert.equal(mineA.unreadCount, 1);

    const read = await request('/api/notifications/read-all', { as: world.seekerA.id, method: 'PATCH' });
    assert.equal(read.status, 200);

    const notifications = getData().notifications;
    assert.equal(notifications.find((item) => item.id === world.notificationA.id).read, true);
    assert.equal(notifications.find((item) => item.id === world.notificationB.id).read, false);
  }));

test('AT-31.4: a recruiter cannot read job seeker data and a logged-out user is rejected', () =>
  withWorld(async ({ world, request }) => {
    assert.equal((await request('/api/applications/me', { as: world.recruiterA.id })).status, 403);
    assert.equal((await request('/api/applications/me')).status, 401);
    assert.equal((await request('/api/notifications')).status, 401);
    assert.equal((await request('/api/notifications/read-all', { method: 'PATCH' })).status, 401);
    assert.equal((await request('/api/saved-jobs', { as: world.recruiterA.id })).status, 403);
    assert.equal((await request('/api/saved-jobs')).status, 401);
  }));

test('AT-31.4: nobody can change another job seeker\'s notes or withdraw their application', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();
    const id = world.applicationA1.id;

    const attacks = [
      { as: world.seekerB.id, path: `/api/applications/${id}/notes`, body: { notes: 'hacked' }, status: 404 },
      { as: world.recruiterA.id, path: `/api/applications/${id}/notes`, body: { notes: 'hacked' }, status: 404 },
      { as: world.seekerB.id, path: `/api/applications/${id}/withdraw`, body: undefined, status: 404 },
      { as: world.recruiterA.id, path: `/api/applications/${id}/withdraw`, body: undefined, status: 403 },
    ];

    for (const attack of attacks) {
      const res = await request(attack.path, { as: attack.as, method: 'PATCH', body: attack.body });
      assert.equal(res.status, attack.status, `${attack.as} on ${attack.path}`);
    }

    assert.deepEqual(snapshot(), before);
  }));

  test('AT-6: a recruiter gets 403 on every job seeker endpoint and nothing changes', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();

    const seekerEndpoints = [
      { name: 'GET /api/applications/me', method: 'GET', path: '/api/applications/me' },
      { name: 'GET /api/applications/me/stats', method: 'GET', path: '/api/applications/me/stats' },
      { name: 'GET /api/saved-jobs', method: 'GET', path: '/api/saved-jobs' },
      { name: 'PATCH /api/applications/:id/withdraw', method: 'PATCH', path: `/api/applications/${world.applicationA1.id}/withdraw` },
    ];

    for (const endpoint of seekerEndpoints) {
      const res = await request(endpoint.path, { as: world.recruiterA.id, method: endpoint.method });
      assert.equal(res.status, 403, `${endpoint.name} as a recruiter`);

      const loggedOut = await request(endpoint.path, { method: endpoint.method });
      assert.equal(loggedOut.status, 401, `${endpoint.name} logged out`);
    }

    assert.deepEqual(snapshot(), before);
  }));