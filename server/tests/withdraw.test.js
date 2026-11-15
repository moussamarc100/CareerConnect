const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const database = require('../utils/database');
let data;
database.readData = name => structuredClone(data[name]);
database.writeData = (name, value) => { data[name] = structuredClone(value); };
const applications = require('../routes/applications');
const jobs = require('../routes/jobs');

test('US-15: withdraw, refresh, recruiter filtering, and reapply through the real routes', async () => {
  data = {
    users: [{ id: 'student', role: 'employee' }, { id: 'other', role: 'employee' }, { id: 'recruiter', role: 'employer' }],
    profiles: [{ userId: 'student', resumeId: 'resume-test', resumeName: 'test.pdf' }],
    jobs: [{ id: 'job', recruiterId: 'recruiter', status: 'open', title: 'Test job' }],
    applications: [],
    notifications: [],
  };
  const app = express();
  app.use(express.json());
  // This header is only used in this isolated test server, never in the real app.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/applications', applications);
  app.use('/api/jobs', jobs);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(path, user = 'student', method = 'GET', body) {
    return fetch(base + path, { method, headers: { ...(user ? { 'test-user': user } : {}), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  }
  try {
    const apply = () => request('/api/applications', 'student', 'POST', { jobId: 'job' });
    const submitted = await apply();
    assert.equal(submitted.status, 201);
    const id = (await submitted.json()).application.id;
    assert.equal((await apply()).status, 409);
    const path = `/api/applications/${id}/withdraw`;
    assert.equal((await request(path, null, 'PATCH')).status, 401);
    assert.equal((await request(path, 'other', 'PATCH')).status, 404);
    assert.equal((await request(path, 'recruiter', 'PATCH')).status, 403);
    assert.equal((await request('/api/applications/missing/withdraw', 'student', 'PATCH')).status, 404);
    for (const status of ['Under Review', 'Interview', 'Offered', 'Rejected']) {
      data.applications[0].status = status;
      assert.equal((await request(path, 'student', 'PATCH')).status, 409);
      assert.equal(data.applications[0].status, status);
    }
    data.applications[0].status = 'Applied';
    assert.equal((await request(path, 'student', 'PATCH')).status, 200);
    assert.deepEqual(data.applications[0].history.map(entry => entry.status), ['Applied', 'Withdrawn']);
    assert.equal(data.applications[0].history[1].changedBy, 'student');
    assert.ok(data.applications[0].history[1].changedAt);
    assert.equal((await request(path, 'student', 'PATCH')).status, 409);
    const mine = await (await request('/api/applications/me')).json();
    assert.equal(mine.applications[0].status, 'Withdrawn');
    const list = await (await request('/api/jobs/job/applications', 'recruiter')).json();
    assert.deepEqual(list.applications, []);
    assert.equal((await request(`/api/applications/${id}/status`, 'recruiter', 'PATCH', { status: 'Interview' })).status, 409);
    const reapplied = await apply();
    assert.equal(reapplied.status, 201);
    assert.notEqual((await reapplied.json()).application.id, id);
    assert.equal(data.applications[0].status, 'Withdrawn');
    assert.equal((await apply()).status, 409);
    const after = await (await request('/api/jobs/job/applications', 'recruiter')).json();
    assert.equal(after.applications.length, 1);
    assert.equal(after.applications[0].status, 'Applied');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
