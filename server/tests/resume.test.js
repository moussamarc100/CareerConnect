const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
// Resume files go to a temporary folder, never to the real uploads folder.
process.env.RESUME_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'resumes-'));
const database = require('../utils/database');
let data;
database.readData = name => structuredClone(data[name]);
database.writeData = (name, value) => { data[name] = structuredClone(value); };
const profile = require('../routes/profile');
const applications = require('../routes/applications');
const jobs = require('../routes/jobs');

test('US-18: upload, view, replace and delete a resume', async () => {
  data = {
    users: [
      { id: 'student', role: 'employee' },
      { id: 'recruiter', role: 'employer' },
      { id: 'otherRecruiter', role: 'employer' },
    ],
    profiles: [],
    jobs: [{ id: 'job', recruiterId: 'recruiter', status: 'open', title: 'Test job', company: 'Acme' }],
    applications: [],
    notifications: [],
  };
  const app = express();
  app.use(express.json());
  // This header is only used in this isolated test server, never in the real app.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/profile', profile);
  app.use('/api/applications', applications);
  app.use('/api/jobs', jobs);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (url, user = 'student', method = 'GET', body) =>
    fetch(base + url, { method, headers: user ? { 'test-user': user } : {}, body });
  const upload = (name, content, user = 'student') => {
    const form = new FormData();
    form.append('resume', new Blob([content]), name);
    return request('/api/profile/resume', user, 'POST', form);
  };
  const filesOnDisk = () => fs.readdirSync(process.env.RESUME_DIR);

  try {
    // Nothing uploaded yet.
    assert.equal((await request('/api/profile/resume')).status, 404);
    assert.equal((await request('/api/profile/resume', 'student', 'DELETE')).status, 404);

    // Valid upload: saved, name and date returned.
    const first = await upload('cv.pdf', 'first resume');
    assert.equal(first.status, 200);
    const firstBody = await first.json();
    assert.equal(firstBody.resumeName, 'cv.pdf');
    assert.ok(firstBody.resumeUploadedAt);
    assert.equal(data.profiles[0].resumeName, 'cv.pdf');
    assert.equal(filesOnDisk().length, 1);

    // The job seeker can open their own resume.
    const viewed = await request('/api/profile/resume');
    assert.equal(viewed.status, 200);
    assert.equal(await viewed.text(), 'first resume');

    // Wrong file type and files over 5MB are refused and nothing changes.
    assert.equal((await upload('virus.exe', 'x')).status, 400);
    assert.equal((await upload('big.pdf', Buffer.alloc(5 * 1024 * 1024 + 1))).status, 400);
    assert.equal(data.profiles[0].resumeName, 'cv.pdf');
    assert.equal(filesOnDisk().length, 1);

    // Recruiters can't upload; not logged in is refused.
    assert.equal((await upload('cv.pdf', 'x', 'recruiter')).status, 403);
    assert.equal((await request('/api/profile/resume', null)).status, 401);

    // Replace: the new file is used and the unused old file is removed.
    assert.equal((await upload('cv2.docx', 'second resume')).status, 200);
    assert.equal(data.profiles[0].resumeName, 'cv2.docx');
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.equal(filesOnDisk().length, 1);
    assert.equal(await (await request('/api/profile/resume')).text(), 'second resume');

    // Apply, then the recruiter who owns the job can open that resume.
    const applied = await fetch(base + '/api/applications', {
      method: 'POST',
      headers: { 'test-user': 'student', 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: 'job' }),
    });
    assert.equal(applied.status, 201);
    const applicationId = (await applied.json()).application.id;
    const list = await (await request('/api/jobs/job/applications', 'recruiter')).json();
    assert.equal(list.applications[0].resumeUrl, `/api/applications/${applicationId}/resume`);
    const recruiterView = await request(`/api/applications/${applicationId}/resume`, 'recruiter');
    assert.equal(recruiterView.status, 200);
    assert.equal(await recruiterView.text(), 'second resume');
    assert.equal((await request(`/api/applications/${applicationId}/resume`, 'otherRecruiter')).status, 403);
    assert.equal((await request(`/api/applications/${applicationId}/resume`, 'student')).status, 403);

    // Delete: profile is cleared, but the resume sent with the application is kept.
    assert.equal((await request('/api/profile/resume', 'student', 'DELETE')).status, 200);
    assert.equal(data.profiles[0].resumeName, undefined);
    assert.equal(data.profiles[0].resumeId, undefined);
    assert.equal((await request('/api/profile/resume')).status, 404);
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.equal(
      await (await request(`/api/applications/${applicationId}/resume`, 'recruiter')).text(),
      'second resume'
    );

    // Without a resume the job seeker can't apply to another job.
    data.jobs.push({ id: 'job2', recruiterId: 'recruiter', status: 'open', title: 'Second', company: 'Acme' });
    const blocked = await fetch(base + '/api/applications', {
      method: 'POST',
      headers: { 'test-user': 'student', 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: 'job2' }),
    });
    assert.equal(blocked.status, 400);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(process.env.RESUME_DIR, { recursive: true, force: true });
  }
});
