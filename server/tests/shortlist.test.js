const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const database = require('../utils/database');
// Fake records keep these tests away from real account and application files.
let data;
database.readData = name => structuredClone(data[name]);
database.writeData = (name, value) => { data[name] = structuredClone(value); };
const applications = require('../routes/applications');
const jobs = require('../routes/jobs');

test('US-14: shortlist and notes persist and stay private to the posting owner', async () => {
  data = {
    users: [{ id: 'student', role: 'employee' }, { id: 'owner', role: 'employer' }, { id: 'other', role: 'employer' }],
    profiles: [],
    jobs: [{ id: 'job', recruiterId: 'owner' }],
    applications: [{ id: 'a1', userId: 'student', jobId: 'job', status: 'Applied', appliedAt: '2026-10-01' }],
  };
  const app = express();
  app.use(express.json());
  // Session substitute for this test server only.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/applications', applications);
  app.use('/api/jobs', jobs);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, user, method = 'GET', body) => fetch(base + path, {
    method, headers: { ...(user ? { 'test-user': user } : {}), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  try {
    for (const [route, body] of [['shortlist', { shortlisted: true }], ['recruiter-notes', { recruiterNotes: 'Strong candidate' }]]) {
      const path = `/api/applications/a1/${route}`;
      assert.equal((await request(path, null, 'PATCH', body)).status, 401);
      assert.equal((await request(path, 'student', 'PATCH', body)).status, 403);
      assert.equal((await request(path, 'other', 'PATCH', body)).status, 403);
      assert.equal((await request(path, 'owner', 'PATCH', body)).status, 200);
    }
    const refreshed = await (await request('/api/jobs/job/applications', 'owner')).json();
    assert.equal(refreshed.applications[0].shortlisted, true);
    assert.equal(refreshed.applications[0].recruiterNotes, 'Strong candidate');
    const seeker = await (await request('/api/applications/me', 'student')).json();
    assert.equal('recruiterNotes' in seeker.applications[0], false);
    assert.equal('shortlisted' in seeker.applications[0], false);
    assert.equal((await request('/api/jobs/job/applications', 'other')).status, 403);
    assert.equal((await request('/api/applications/a1/shortlist', 'owner', 'PATCH', { shortlisted: 'yes' })).status, 400);
    assert.equal((await request('/api/applications/a1/recruiter-notes', 'owner', 'PATCH', { recruiterNotes: 123 })).status, 400);
    assert.equal((await request('/api/applications/a1/recruiter-notes', 'owner', 'PATCH', { recruiterNotes: 'x'.repeat(2001) })).status, 400);
    assert.equal((await request('/api/applications/a1/shortlist', 'owner', 'PATCH', { shortlisted: false })).status, 200);
    assert.equal((await request('/api/applications/a1/recruiter-notes', 'owner', 'PATCH', { recruiterNotes: '' })).status, 200);
    assert.equal(data.applications[0].shortlisted, false);
    assert.equal(data.applications[0].recruiterNotes, '');
    data.applications[0].status = 'Withdrawn';
    assert.equal((await request('/api/applications/a1/shortlist', 'owner', 'PATCH', { shortlisted: true })).status, 409);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
