const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const database = require('../utils/database');
let data;
database.readData = name => structuredClone(data[name]);
database.writeData = (name, value) => { data[name] = structuredClone(value); };
const jobs = require('../routes/jobs');
const applications = require('../routes/applications');

function seed() {
  data = {
    users: [
      { id: 'student', role: 'employee', fullName: 'Sam Student', email: 'sam@test.com' },
      { id: 'recruiter', role: 'employer', fullName: 'Rita Recruiter', email: 'rita@test.com' },
      { id: 'otherRecruiter', role: 'employer', fullName: 'Omar Other', email: 'omar@test.com' },
    ],
    profiles: [{ userId: 'student', headline: 'Junior developer', resumeId: 'resume-1', resumeName: 'sam.pdf' }],
    jobs: [{ id: 'job', recruiterId: 'recruiter', status: 'open', title: 'Test job', company: 'Acme' }],
    applications: [
      {
        id: 'app1', userId: 'student', jobId: 'job', resumeId: 'resume-1', resumeName: 'sam.pdf',
        coverNote: 'I would love to join Acme.', status: 'Applied', shortlisted: false, recruiterNotes: 'Strong profile',
        history: [{ status: 'Applied', changedAt: '2026-11-01T10:00:00.000Z' }],
        appliedAt: '2026-11-01T10:00:00.000Z',
      },
      {
        id: 'app2', userId: 'student', jobId: 'job', resumeId: 'resume-1', resumeName: 'sam.pdf',
        coverNote: '', status: 'Withdrawn', shortlisted: false, recruiterNotes: '',
        history: [
          { status: 'Applied', changedAt: '2026-11-02T10:00:00.000Z' },
          { status: 'Withdrawn', changedAt: '2026-11-03T10:00:00.000Z' },
        ],
        appliedAt: '2026-11-02T10:00:00.000Z',
      },
    ],
    notifications: [],
  };
}

async function withServer(run) {
  seed();
  const app = express();
  app.use(express.json());
  // This header is only used in this isolated test server, never in the real app.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/jobs', jobs);
  app.use('/api/applications', applications);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, user, method = 'GET', body) => fetch(base + path, {
    method,
    headers: { ...(user ? { 'test-user': user } : {}), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  try {
    await run(request);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('AT-23.1: recruiter sees cover note, resume link and full details', async () => {
  await withServer(async request => {
    const res = await request('/api/jobs/job/applications/app1', 'recruiter');
    assert.equal(res.status, 200);
    const { application } = await res.json();
    assert.equal(application.applicantName, 'Sam Student');
    assert.equal(application.applicantEmail, 'sam@test.com');
    assert.equal(application.headline, 'Junior developer');
    assert.equal(application.coverNote, 'I would love to join Acme.');
    assert.equal(application.resumeUrl, '/api/applications/app1/resume');
    assert.equal(application.shortlisted, false);
    assert.equal(application.recruiterNotes, 'Strong profile');
    assert.deepEqual(application.history.map(entry => entry.status), ['Applied']);

    // The applicants list also includes the cover note.
    const list = await (await request('/api/jobs/job/applications', 'recruiter')).json();
    assert.equal(list.applications[0].coverNote, 'I would love to join Acme.');
  });
});

test('AT-23.2: recruiter sets "Under Review" from the detail view and it is saved', async () => {
  await withServer(async request => {
    const res = await request('/api/applications/app1/status', 'recruiter', 'PATCH', { status: 'Under Review' });
    assert.equal(res.status, 200);
    assert.equal(data.applications[0].status, 'Under Review');
    assert.deepEqual(data.applications[0].history.map(entry => entry.status), ['Applied', 'Under Review']);

    const detail = await (await request('/api/jobs/job/applications/app1', 'recruiter')).json();
    assert.equal(detail.application.status, 'Under Review');
    assert.equal(detail.application.history.length, 2);
  });
});

test('AT-23.3: another recruiter (or a job seeker) cannot open the candidate', async () => {
  await withServer(async request => {
    assert.equal((await request('/api/jobs/job/applications/app1', 'otherRecruiter')).status, 403);
    assert.equal((await request('/api/jobs/job/applications/app1', 'student')).status, 403);
    assert.equal((await request('/api/jobs/missing/applications/app1', 'recruiter')).status, 404);
    assert.equal((await request('/api/jobs/job/applications/missing', 'recruiter')).status, 404);
  });
});

test('AT-23.4: a withdrawn application cannot be changed (409) and is not shown', async () => {
  await withServer(async request => {
    const res = await request('/api/applications/app2/status', 'recruiter', 'PATCH', { status: 'Under Review' });
    assert.equal(res.status, 409);
    assert.equal(data.applications[1].status, 'Withdrawn');
    assert.equal(data.applications[1].history.length, 2);

    assert.equal((await request('/api/jobs/job/applications/app2', 'recruiter')).status, 404);
  });
});