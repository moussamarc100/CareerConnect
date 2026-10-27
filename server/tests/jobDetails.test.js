const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const database = require('../utils/database');
let data;
database.readData = name => structuredClone(data[name]);
database.writeData = (name, value) => { data[name] = structuredClone(value); };
const jobs = require('../routes/jobs');
const applications = require('../routes/applications');

const FUTURE = '2099-12-31';

function makeData() {
  return {
    users: [
      { id: 'student', role: 'employee' },
      { id: 'recruiter', role: 'employer' },
    ],
    profiles: [{ userId: 'student', resumeId: 'resume-test.pdf', resumeName: 'test.pdf' }],
    jobs: [
      {
        id: 'job-open', recruiterId: 'recruiter', status: 'open', title: 'Frontend Developer',
        company: 'Acme', location: 'Montreal', type: 'Full-time',
        salaryRange: { min: 60000, max: 80000 },
        description: 'Line one.\nLine two.', deadline: FUTURE,
      },
      {
        id: 'job-closed', recruiterId: 'recruiter', status: 'closed', title: 'Old job',
        company: 'Acme', location: 'Remote', type: 'Part-time',
        salaryRange: { min: 1, max: 2 }, description: 'Closed.', deadline: FUTURE,
      },
    ],
    applications: [],
    notifications: [],
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());
  // This header is only used in this isolated test server, never in the real app.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/jobs', jobs);
  app.use('/api/applications', applications);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, user = 'student', method = 'GET', body) =>
    fetch(base + path, {
      method,
      headers: { ...(user ? { 'test-user': user } : {}), 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  return { server, request };
}

test('US-16: a job seeker can open the full details of a job', async () => {
  data = makeData();
  const { server, request } = await startServer();
  try {
    const res = await request('/api/jobs/job-open');
    assert.equal(res.status, 200);
    const { job } = await res.json();
    assert.equal(job.title, 'Frontend Developer');
    assert.equal(job.company, 'Acme');
    assert.equal(job.location, 'Montreal');
    assert.equal(job.type, 'Full-time');
    assert.deepEqual(job.salaryRange, { min: 60000, max: 80000 });
    assert.equal(job.description, 'Line one.\nLine two.');

    // A closed job can still be read (the page shows it as closed).
    const closed = await (await request('/api/jobs/job-closed')).json();
    assert.equal(closed.job.status, 'closed');

    // Unknown id -> 404 ("Job not found" page); not logged in -> 401.
    assert.equal((await request('/api/jobs/does-not-exist')).status, 404);
    assert.equal((await request('/api/jobs/job-open', null)).status, 401);

    // The other job routes still work next to /:id.
    assert.equal((await request('/api/jobs/mine', 'recruiter')).status, 200);
    assert.equal((await request('/api/jobs/job-open/applications', 'recruiter')).status, 200);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('US-17: applying gives a confirmation, shows as applied, and cannot be repeated', async () => {
  data = makeData();
  const { server, request } = await startServer();
  try {
    // Confirmation on success.
    const applied = await request('/api/applications', 'student', 'POST', { jobId: 'job-open' });
    assert.equal(applied.status, 201);
    const body = await applied.json();
    assert.match(body.message, /submitted successfully/);
    assert.equal(body.application.status, 'Applied');

    // The Applied state the buttons rely on: the job is in "my applications".
    const mine = await (await request('/api/applications/me')).json();
    assert.equal(mine.applications.length, 1);
    assert.equal(mine.applications[0].jobId, 'job-open');
    assert.equal(mine.applications[0].status, 'Applied');

    // Second attempt is refused.
    const again = await request('/api/applications', 'student', 'POST', { jobId: 'job-open' });
    assert.equal(again.status, 409);
    assert.match((await again.json()).message, /already applied/);
    assert.equal(data.applications.length, 1);

    // Closed job, unknown job, past deadline and recruiters are refused.
    assert.equal((await request('/api/applications', 'student', 'POST', { jobId: 'job-closed' })).status, 404);
    assert.equal((await request('/api/applications', 'student', 'POST', { jobId: 'nope' })).status, 404);
    assert.equal((await request('/api/applications', 'recruiter', 'POST', { jobId: 'job-open' })).status, 403);
    data.jobs.push({ ...data.jobs[0], id: 'job-late', deadline: '2020-01-01' });
    assert.equal((await request('/api/applications', 'student', 'POST', { jobId: 'job-late' })).status, 400);

    // After withdrawing, the user may apply again (button goes back to "Apply").
    data.applications[0].status = 'Applied';
    const id = data.applications[0].id;
    assert.equal((await request(`/api/applications/${id}/withdraw`, 'student', 'PATCH')).status, 200);
    assert.equal((await request('/api/applications', 'student', 'POST', { jobId: 'job-open' })).status, 201);

    // Without a resume the application is refused.
    data.profiles = [];
    data.jobs.push({ ...data.jobs[0], id: 'job-two' });
    assert.equal((await request('/api/applications', 'student', 'POST', { jobId: 'job-two' })).status, 400);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
