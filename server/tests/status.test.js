const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const database = require('../utils/database');
let data;
database.readData = name => structuredClone(data[name]);
database.writeData = (name, value) => { data[name] = structuredClone(value); };
const applications = require('../routes/applications');

test('US-19: recruiter sets "Under Review" and the job seeker sees it', async () => {
  data = {
    users: [
      { id: 'student', role: 'employee' },
      { id: 'recruiter', role: 'employer' },
      { id: 'otherRecruiter', role: 'employer' },
    ],
    profiles: [{ userId: 'student', resumeId: 'resume-test', resumeName: 'test.pdf' }],
    jobs: [{ id: 'job', recruiterId: 'recruiter', status: 'open', title: 'Test job', company: 'Acme' }],
    applications: [],
    notifications: [],
  };
  const app = express();
  app.use(express.json());
  // This header is only used in this isolated test server, never in the real app.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/applications', applications);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(path, user = 'student', method = 'GET', body) {
    return fetch(base + path, {
      method,
      headers: { ...(user ? { 'test-user': user } : {}), 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  try {
    const submitted = await request('/api/applications', 'student', 'POST', { jobId: 'job' });
    assert.equal(submitted.status, 201);
    const id = (await submitted.json()).application.id;
    const path = `/api/applications/${id}/status`;

    // Only the recruiter who owns the posting can change the status.
    assert.equal((await request(path, 'student', 'PATCH', { status: 'Under Review' })).status, 403);
    assert.equal((await request(path, 'otherRecruiter', 'PATCH', { status: 'Under Review' })).status, 403);

    // Invalid statuses are rejected ("Applied" is the starting status, not a recruiter action).
    assert.equal((await request(path, 'recruiter', 'PATCH', { status: 'Hired' })).status, 400);
    assert.equal((await request(path, 'recruiter', 'PATCH', { status: 'Applied' })).status, 400);

    // Applied -> Under Review works and is saved in the history.
    const updated = await request(path, 'recruiter', 'PATCH', { status: 'Under Review' });
    assert.equal(updated.status, 200);
    assert.equal(data.applications[0].status, 'Under Review');
    assert.deepEqual(data.applications[0].history.map(entry => entry.status), ['Applied', 'Under Review']);

    // The job seeker sees the new status and gets a notification.
    const mine = await (await request('/api/applications/me')).json();
    assert.equal(mine.applications[0].status, 'Under Review');
    // Recruiters now receive a separate notification when an application is submitted.
    const statusNotice = data.notifications.find(item => item.userId === 'student' && item.type === 'status');
    assert.ok(statusNotice);
    assert.match(statusNotice.message, /Under Review/);

    // The rest of the pipeline still works from Under Review.
    assert.equal((await request(path, 'recruiter', 'PATCH', { status: 'Interview' })).status, 200);
    assert.deepEqual(
      data.applications[0].history.map(entry => entry.status),
      ['Applied', 'Under Review', 'Interview']
    );
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
