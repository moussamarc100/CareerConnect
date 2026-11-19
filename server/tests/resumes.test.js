const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');

// Resume files go to a temporary folder, never to the real uploads folder.
process.env.RESUME_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'multi-resumes-'));
delete process.env.GEMINI_API_KEY;

const database = require('../utils/database');
let data;
database.readData = (name) => structuredClone(data[name] || []);
database.writeData = (name, value) => { data[name] = structuredClone(value); };

const aiClient = require('../utils/aiClient');
const realGenerateText = aiClient.generateText;
const { saveResumeFile } = require('../utils/resumeStorage');
const { getResumes, normalizePrimary, withResumes, cleanLabel } = require('../utils/resumes');

const profileRoutes = require('../routes/profile');
const resumesRoutes = require('../routes/resumes');
const applicationRoutes = require('../routes/applications');
const jobRoutes = require('../routes/jobs');
const feedbackRoutes = require('../routes/resumeFeedback');

// A minimal text PDF, so the AI feedback route can read it (same idea as resumeFeedback.test.js).
function makePdf(lines) {
  const content = ['BT', '/F1 12 Tf', '72 720 Td', '16 TL']
    .concat(lines.map((line) => `(${line}) Tj T*`)).concat(['ET']).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let body = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(body));
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(body);
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => { body += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(body);
}

const DEV_LINES = ['Dev Person', 'Backend developer who built Node.js and Express services for 40 students'];
const DATA_LINES = ['Data Person', 'Data analyst who built Python and SQL dashboards for a research lab team'];
const GOOD_AI_ANSWER = JSON.stringify({ content: ['Add numbers.'], formatting: ['Shorten it.'], keywords: ['Add SQL.'] });

function resetData() {
  data = {
    users: [
      { id: 'seeker', role: 'employee', fullName: 'Sam Seeker' },
      { id: 'seekerB', role: 'employee', fullName: 'Blake Other' },
      { id: 'recruiter', role: 'employer' },
    ],
    profiles: [],
    jobs: [{ id: 'job', recruiterId: 'recruiter', status: 'open', title: 'Dev', company: 'Acme', deadline: '2099-12-31' }],
    applications: [],
    notifications: [],
    savedJobs: [],
  };
}

async function withServer(run) {
  resetData();
  const app = express();
  app.use(express.json());
  // This header only exists in this isolated test server.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/profile/resumes', resumesRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/profile/resume/feedback', feedbackRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/jobs', jobRoutes);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = (url, user = 'seeker', method = 'GET', body) => fetch(base + url, {
    method,
    headers: { ...(user ? { 'test-user': user } : {}), ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
    body: body && !(body instanceof FormData) ? JSON.stringify(body) : body,
  });
  const add = (label, content = makePdf(DEV_LINES), fileName = 'cv.pdf', user = 'seeker') => {
    const form = new FormData();
    form.append('resume', new Blob([content]), fileName);
    if (label !== undefined) form.append('label', label);
    return call('/api/profile/resumes', user, 'POST', form);
  };
  const list = async (user = 'seeker') => (await (await call('/api/profile/resumes', user)).json()).resumes;

  try {
    await run({ call, add, list });
  } finally {
    aiClient.generateText = realGenerateText;
    await new Promise((resolve) => server.close(resolve));
  }
}

test('AT-33.1: the first resume uploaded becomes the primary one', () => withServer(async ({ add, list }) => {
  const res = await add('Dev CV');
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.resume.label, 'Dev CV');
  assert.equal(body.resume.isPrimary, true);
  assert.equal((await list()).length, 1);
  // The old single-resume fields mirror the primary resume.
  assert.equal(data.profiles[0].resumeId, body.resume.id);
  assert.equal(data.profiles[0].resumeName, 'cv.pdf');
}));

test('AT-33.2: a second resume is added and the first stays primary', () => withServer(async ({ add, list }) => {
  await add('Dev CV');
  assert.equal((await add('Data CV', makePdf(DATA_LINES), 'data.pdf')).status, 201);
  const resumes = await list();
  assert.deepEqual(resumes.map((r) => [r.label, r.isPrimary]), [['Dev CV', true], ['Data CV', false]]);
}));

test('AT-33.3: setting a resume as primary leaves exactly one primary', () => withServer(async ({ call, add, list }) => {
  await add('Dev CV');
  const second = await (await add('Data CV', makePdf(DATA_LINES), 'data.pdf')).json();
  const res = await call(`/api/profile/resumes/${second.resume.id}/primary`, 'seeker', 'PATCH');
  assert.equal(res.status, 200);
  const resumes = await list();
  assert.equal(resumes.filter((r) => r.isPrimary).length, 1);
  assert.equal(resumes.find((r) => r.isPrimary).label, 'Data CV');
  assert.equal(data.profiles[0].resumeName, 'data.pdf');
}));

test('AT-33.4: a 6th resume is refused and nothing is saved', () => withServer(async ({ add, list }) => {
  for (let i = 1; i <= 5; i += 1) assert.equal((await add(`CV ${i}`)).status, 201);
  const filesBefore = fs.readdirSync(process.env.RESUME_DIR).length;
  const res = await add('CV 6');
  assert.equal(res.status, 400);
  assert.match((await res.json()).message, /up to 5/);
  assert.equal((await list()).length, 5);
  assert.equal(fs.readdirSync(process.env.RESUME_DIR).length, filesBefore);
}));

test('AT-33.5: bad file type, big file, too long or duplicate name are refused', () => withServer(async ({ add, list }) => {
  await add('Dev CV');
  const filesBefore = fs.readdirSync(process.env.RESUME_DIR).length;
  assert.equal((await add('Bad', Buffer.from('x'), 'virus.exe')).status, 400);
  assert.equal((await add('Big', Buffer.alloc(5 * 1024 * 1024 + 1), 'big.pdf')).status, 400);
  assert.equal((await add('x'.repeat(41))).status, 400);
  assert.equal((await add('dev cv')).status, 409);
  assert.equal((await list()).length, 1);
  assert.equal(fs.readdirSync(process.env.RESUME_DIR).length, filesBefore);
}));

test('a blank name falls back to the file name, and a resume can be renamed', () => withServer(async ({ call, add, list }) => {
  const created = await (await add(undefined, makePdf(DEV_LINES), 'My Backend CV.pdf')).json();
  assert.equal(created.resume.label, 'My Backend CV');
  assert.equal((await call(`/api/profile/resumes/${created.resume.id}`, 'seeker', 'PATCH', { label: '  ' })).status, 400);
  const renamed = await call(`/api/profile/resumes/${created.resume.id}`, 'seeker', 'PATCH', { label: 'Dev CV' });
  assert.equal(renamed.status, 200);
  assert.equal((await list())[0].label, 'Dev CV');
}));

test('AT-33.6: deleting the primary resume promotes the newest remaining one', () => withServer(async ({ call, add, list }) => {
  const first = await (await add('Dev CV')).json();
  await add('Data CV', makePdf(DATA_LINES), 'data.pdf');
  assert.equal((await call(`/api/profile/resumes/${first.resume.id}`, 'seeker', 'DELETE')).status, 200);
  const resumes = await list();
  assert.equal(resumes.length, 1);
  assert.equal(resumes[0].label, 'Data CV');
  assert.equal(resumes[0].isPrimary, true);
  assert.equal(data.profiles[0].resumeName, 'data.pdf');

  // Deleting the last resume leaves the profile without one.
  assert.equal((await call(`/api/profile/resumes/${resumes[0].id}`, 'seeker', 'DELETE')).status, 200);
  assert.deepEqual(await list(), []);
  assert.equal(data.profiles[0].resumeId, undefined);
}));

test('AT-33.7: applying with a chosen resume stores that resume, its file name and its label', () => withServer(async ({ call, add }) => {
  await add('Dev CV');
  const data2 = await (await add('Data CV', makePdf(DATA_LINES), 'data.pdf')).json();
  const res = await call('/api/applications', 'seeker', 'POST', { jobId: 'job', resumeId: data2.resume.id });
  assert.equal(res.status, 201);
  const saved = data.applications[0];
  assert.equal(saved.resumeId, data2.resume.id);
  assert.equal(saved.resumeName, 'data.pdf');
  assert.equal(saved.resumeLabel, 'Data CV');
}));

test('AT-33.8: applying without choosing attaches the primary resume', () => withServer(async ({ call, add }) => {
  const dev = await (await add('Dev CV')).json();
  await add('Data CV', makePdf(DATA_LINES), 'data.pdf');
  assert.equal((await call('/api/applications', 'seeker', 'POST', { jobId: 'job' })).status, 201);
  assert.equal(data.applications[0].resumeId, dev.resume.id);
  assert.equal(data.applications[0].resumeLabel, 'Dev CV');
}));

test('AT-33.9: renaming or deleting a resume later does not change a submitted application', () => withServer(async ({ call, add }) => {
  const dev = await (await add('Dev CV', makePdf(DEV_LINES))).json();
  await add('Data CV', makePdf(DATA_LINES), 'data.pdf');
  const applied = await (await call('/api/applications', 'seeker', 'POST', { jobId: 'job', resumeId: dev.resume.id })).json();
  const id = applied.application.id;

  await call(`/api/profile/resumes/${dev.resume.id}`, 'seeker', 'PATCH', { label: 'Renamed' });
  assert.equal((await call(`/api/profile/resumes/${dev.resume.id}`, 'seeker', 'DELETE')).status, 200);
  await new Promise((resolve) => setTimeout(resolve, 50));

  // The recruiter still sees the original label and can open the original file.
  const detail = await (await call(`/api/jobs/job/applications/${id}`, 'recruiter')).json();
  assert.equal(detail.application.resumeLabel, 'Dev CV');
  const file = await call(`/api/applications/${id}/resume`, 'recruiter');
  assert.equal(file.status, 200);
  assert.match(Buffer.from(await file.arrayBuffer()).toString('latin1'), /Backend developer/);
  const listView = await (await call('/api/jobs/job/applications', 'recruiter')).json();
  assert.equal(listView.applications[0].resumeLabel, 'Dev CV');
}));

test("AT-33.10: another user's resume cannot be attached to an application", () => withServer(async ({ call, add }) => {
  const other = await (await add('Other CV', makePdf(DATA_LINES), 'other.pdf', 'seekerB')).json();
  await add('Dev CV');
  const res = await call('/api/applications', 'seeker', 'POST', { jobId: 'job', resumeId: other.resume.id });
  assert.equal(res.status, 400);
  assert.equal(data.applications.length, 0);
  assert.equal((await call('/api/applications', 'seeker', 'POST', { jobId: 'job', resumeId: 'nope' })).status, 400);
  assert.equal((await call('/api/applications', 'seeker', 'POST', { jobId: 'job', resumeId: 42 })).status, 400);
  assert.equal(data.applications.length, 0);
}));

test('AT-33.11: feedback is created for the chosen resume, not the primary one', () => withServer(async ({ call, add }) => {
  await add('Dev CV', makePdf(DEV_LINES));
  const second = await (await add('Data CV', makePdf(DATA_LINES), 'data.pdf')).json();
  const prompts = [];
  aiClient.generateText = async (prompt) => { prompts.push(prompt); return GOOD_AI_ANSWER; };

  const res = await call('/api/profile/resume/feedback', 'seeker', 'POST', { resumeId: second.resume.id });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.aiGenerated, true);
  assert.equal(body.resumeId, second.resume.id);
  assert.equal(body.resumeLabel, 'Data CV');
  assert.equal(prompts.length, 1);
  assert.match(prompts[0], /Data analyst/);
  assert.doesNotMatch(prompts[0], /Backend developer/);

  // Without a body the primary resume is used, as before US-33.
  const primary = await call('/api/profile/resume/feedback', 'seeker', 'POST');
  assert.equal((await primary.json()).resumeLabel, 'Dev CV');
  assert.match(prompts[1], /Backend developer/);
}));

test("AT-33.12: feedback for another user's or an unknown resume gives 404 and no AI call", () => withServer(async ({ call, add }) => {
  const other = await (await add('Other CV', makePdf(DATA_LINES), 'other.pdf', 'seekerB')).json();
  await add('Dev CV');
  let calls = 0;
  aiClient.generateText = async () => { calls += 1; return GOOD_AI_ANSWER; };
  assert.equal((await call('/api/profile/resume/feedback', 'seeker', 'POST', { resumeId: other.resume.id })).status, 404);
  assert.equal((await call('/api/profile/resume/feedback', 'seeker', 'POST', { resumeId: 'missing.pdf' })).status, 404);
  assert.equal((await call('/api/profile/resume/feedback', 'seeker', 'POST', { resumeId: { $ne: 1 } })).status, 404);
  assert.equal(calls, 0);
}));

test('AT-33.13: a profile with only the old single resume still works', () => withServer(async ({ call, list }) => {
  saveResumeFile('resume-seeker-legacy.pdf', makePdf(DEV_LINES));
  data.profiles = [{ userId: 'seeker', resumeId: 'resume-seeker-legacy.pdf', resumeName: 'old cv.pdf', resumeUploadedAt: '2026-10-01T00:00:00.000Z' }];

  const resumes = await list();
  assert.equal(resumes.length, 1);
  assert.equal(resumes[0].isPrimary, true);
  assert.equal(resumes[0].fileName, 'old cv.pdf');
  assert.equal((await call('/api/applications', 'seeker', 'POST', { jobId: 'job' })).status, 201);
  assert.equal(data.applications[0].resumeId, 'resume-seeker-legacy.pdf');

  // Adding another resume converts the profile to the new list without losing the old one.
  const form = new FormData();
  form.append('resume', new Blob([makePdf(DATA_LINES)]), 'new.pdf');
  form.append('label', 'New CV');
  assert.equal((await call('/api/profile/resumes', 'seeker', 'POST', form)).status, 201);
  const after = await list();
  assert.deepEqual(after.map((r) => [r.fileName, r.isPrimary]), [['old cv.pdf', true], ['new.pdf', false]]);
}));

test('AT-33.14: a logged-out user is refused on every resume endpoint', () => withServer(async ({ call }) => {
  for (const [url, method] of [
    ['/api/profile/resumes', 'GET'], ['/api/profile/resumes', 'POST'], ['/api/profile/resumes/x', 'PATCH'],
    ['/api/profile/resumes/x/primary', 'PATCH'], ['/api/profile/resumes/x/file', 'GET'], ['/api/profile/resumes/x', 'DELETE'],
  ]) {
    assert.equal((await call(url, null, method)).status, 401, `${method} ${url}`);
  }
}));

test('AT-33.15: a recruiter is refused on every resume endpoint', () => withServer(async ({ call }) => {
  for (const [url, method] of [
    ['/api/profile/resumes', 'GET'], ['/api/profile/resumes', 'POST'], ['/api/profile/resumes/x', 'PATCH'],
    ['/api/profile/resumes/x/primary', 'PATCH'], ['/api/profile/resumes/x/file', 'GET'], ['/api/profile/resumes/x', 'DELETE'],
  ]) {
    assert.equal((await call(url, 'recruiter', method)).status, 403, `${method} ${url}`);
  }
}));

test("a job seeker cannot open, rename, delete or promote another user's resume", () => withServer(async ({ call, add, list }) => {
  const other = await (await add('Other CV', makePdf(DATA_LINES), 'other.pdf', 'seekerB')).json();
  await add('Dev CV');
  for (const [url, method, body] of [
    [`/api/profile/resumes/${other.resume.id}/file`, 'GET'],
    [`/api/profile/resumes/${other.resume.id}`, 'PATCH', { label: 'Hacked' }],
    [`/api/profile/resumes/${other.resume.id}/primary`, 'PATCH'],
    [`/api/profile/resumes/${other.resume.id}`, 'DELETE'],
  ]) {
    assert.equal((await call(url, 'seeker', method, body)).status, 404, `${method} ${url}`);
  }
  const mine = await list('seekerB');
  assert.equal(mine.length, 1);
  assert.equal(mine[0].label, 'Other CV');
  // The owner can open their own file.
  assert.equal((await call(`/api/profile/resumes/${other.resume.id}/file`, 'seekerB')).status, 200);
}));

test('the old single-resume routes keep working on the primary resume', () => withServer(async ({ call, add, list }) => {
  await add('Dev CV');
  await add('Data CV', makePdf(DATA_LINES), 'data.pdf');
  const form = new FormData();
  form.append('resume', new Blob([makePdf(DATA_LINES)]), 'replacement.pdf');
  assert.equal((await call('/api/profile/resume', 'seeker', 'POST', form)).status, 200);
  let resumes = await list();
  assert.equal(resumes.length, 2);
  assert.deepEqual(resumes.map((r) => [r.label, r.fileName, r.isPrimary]),
    [['Dev CV', 'replacement.pdf', true], ['Data CV', 'data.pdf', false]]);

  assert.equal((await call('/api/profile/resume', 'seeker', 'DELETE')).status, 200);
  resumes = await list();
  assert.deepEqual(resumes.map((r) => [r.label, r.isPrimary]), [['Data CV', true]]);
}));

test('resume helper functions are pure and keep exactly one primary', () => {
  assert.deepEqual(getResumes(undefined), []);
  assert.deepEqual(getResumes({}), []);
  assert.equal(normalizePrimary([]).length, 0);
  const fixed = normalizePrimary([{ id: 'a', isPrimary: true }, { id: 'b', isPrimary: true }, { id: 'c' }]);
  assert.deepEqual(fixed.map((r) => r.isPrimary), [true, false, false]);
  assert.deepEqual(normalizePrimary([{ id: 'a' }, { id: 'b' }]).map((r) => r.isPrimary), [true, false]);

  const profile = withResumes({ userId: 'u', headline: 'Hi', resumeId: 'old', resumeName: 'old.pdf' },
    [{ id: 'new', label: 'New', fileName: 'new.pdf', uploadedAt: 'now', isPrimary: true }]);
  assert.equal(profile.resumeId, 'new');
  assert.equal(profile.resumeName, 'new.pdf');
  assert.equal(profile.headline, 'Hi');
  assert.equal(withResumes(profile, []).resumeId, undefined);

  assert.deepEqual(cleanLabel('  Dev CV ', 'x.pdf'), { label: 'Dev CV' });
  assert.deepEqual(cleanLabel('', 'My file.pdf'), { label: 'My file' });
  assert.ok(cleanLabel('y'.repeat(41), 'x.pdf').error);
});

test('cleanup temporary resume files', () => {
  fs.rmSync(process.env.RESUME_DIR, { recursive: true, force: true });
});
